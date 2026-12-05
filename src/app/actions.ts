"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getFamily } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { CR } from "@/lib/content";
import { LETTER_MAX, ranksFor, splitLetter } from "@/lib/letter";
import type { AiTool } from "@/lib/tool";
import { isScoredDay, missingScores, missingScoresMessage, players, TEAM_DAY } from "@/lib/game";

/* Server actions can be called by anyone with a direct POST, so each one checks who is calling.
   Row level security in the database is the second, independent check. */
export type Result = { ok: true; value?: string } | { ok: false; error: string };

const Day = z.number().int().min(1).max(24);
const bad = (error: string): Result => ({ ok: false, error });

async function member() {
  const f = await getFamily();
  if (!f?.me) throw new Error("Prisijunk su savo paskyra.");
  return f as typeof f & { me: NonNullable<typeof f.me> };
}
async function admin() {
  const f = await member();
  if (!f.admin) throw new Error("Tik administratorius gali tai daryti.");
  return f;
}
async function run(fn: () => Promise<Result>): Promise<Result> {
  try {
    const r = await fn();
    if (r.ok) revalidatePath("/", "layout");
    return r;
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Nepavyko.");
  }
}

const Work = z.object({
  link: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https:\/\//.test(v), "Nuoroda turi prasidėti https://"),
  what: z.string().trim().max(4000),
  prompt: z.string().trim().max(4000),
  bonus: z.boolean(),
});

export async function submitWork(day: number, input: z.input<typeof Work>) {
  return run(async () => {
    const f = await member();
    const d = Day.parse(day);
    /* R-34: days 1 to 5 carry the task only */
    if (!isScoredDay(d)) return bad("Šios dienos pateikti nereikia.");
    const w = Work.safeParse(input);
    if (!w.success) return bad(w.error.issues[0]?.message ?? "Netinkami duomenys.");
    const v = w.data;
    if (!v.link && !v.what) return bad("Įrašyk, ką sukūrei, arba pridėk nuorodą.");
    const sb = await supabaseServer();
    /* no submitted_at: the database stamps the first hand-in and keeps it on edits (R-16) */
    const { error } = await sb.from("submissions").upsert({
      day: d,
      member_id: f.me.id,
      link: v.link || null,
      what: v.what || null,
      prompt: v.prompt || null,
      bonus: v.bonus,
    });
    if (error)
      return bad(
        error.code === "42501"
          ? "Šios dienos pateikti nebegalima: ji įvertinta arba dar užrakinta."
          : "Nepavyko pateikti.",
      );
    return { ok: true };
  });
}

/* R-34: a day that is not scored is finished with one click. The mark is a hand-in row with a fixed text, so the order
   of R-33 works the same on every day, and nothing of it is shown or scored. The database checks the order. */
export async function markDone(day: number) {
  return run(async () => {
    const f = await member();
    const d = Day.parse(day);
    if (isScoredDay(d)) return bad("Šią dieną reikia pateikti darbą.");
    const sb = await supabaseServer();
    const { error } = await sb
      .from("submissions")
      .upsert({ day: d, member_id: f.me.id, what: "Atlikta" }, { onConflict: "day,member_id", ignoreDuplicates: true });
    if (error)
      return bad(error.code === "42501" ? "Pirma atlik ankstesnę dieną." : "Nepavyko pažymėti, kad diena atlikta.");
    return { ok: true };
  });
}

export async function spinWheel(day: number, winner: string) {
  return run(async () => {
    await member();
    const sb = await supabaseServer();
    const d = Day.parse(day);
    const { data, error } = await sb.rpc("spin_wheel", { d, winner: z.uuid().parse(winner) });
    if (error) return bad(spinError(error.message, d === TEAM_DAY));
    return { ok: true, value: String(data) };
  });
}

/* spin_wheel's reasons, in words a child understands; none of them points to Admin.
   On the team day everyone who handed in wins (R-22), so nobody is told someone else won. */
function spinError(m: string, team: boolean) {
  if (m === "no treats left") return "Skanėstų sąraše nieko neliko.";
  if (/^no more spins for day \d+$/.test(m))
    return "Šios dienos ratas jau uždarytas: po naujo vertinimo ratas nebesukamas.";
  if (/^not a winner of day \d+$/.test(m))
    return team ? "Šią dieną ratą suka tie, kas pateikė darbą." : "Šią dieną laimėjo kitas dalyvis.";
  if (/^day \d+ is not scored yet$/.test(m)) return "Ši diena dar neįvertinta.";
  if (m === "only the winner or an admin can spin") return "Ratą suka tas, kas laimėjo dieną.";
  return "Nepavyko pasukti rato.";
}

/* ---------------- admin ---------------- */

const Score = z.number().int().min(1).max(5);
const SCORE_RANGE = "Kiekvienam kriterijui pasirinkite balą nuo 1 iki 5.";
/* scores arrive as the form holds them (an unpicked criterion is null); zod narrows them to whole 1-5 scores */
export async function saveEvaluation(
  day: number,
  scores: Record<string, (number | null)[]>,
  bonus: Record<string, boolean>,
) {
  return run(async () => {
    const f = await admin();
    const d = Day.parse(day);
    if (!isScoredDay(d)) return bad("Šios dienos nevertiname.");
    const p = z
      .object({
        sc: z.record(z.uuid(), z.array(Score.nullable()).length(CR.length)),
        bo: z.record(z.uuid(), z.boolean()),
      })
      .safeParse({ sc: scores, bo: bonus });
    if (!p.success) return bad(SCORE_RANGE);
    if (!Object.keys(p.data.sc).length) return bad("Nėra ką vertinti.");
    const ps = players(f.members);
    const missing = missingScores(d, ps, f.status, p.data.sc);
    if (missing.length) return bad(missingScoresMessage(missing.map((id) => ps.find((m) => m.id === id)!.name)));
    const full = z.record(z.uuid(), z.array(Score)).safeParse(p.data.sc);
    if (!full.success) return bad(SCORE_RANGE);
    const sc = full.data,
      bo = p.data.bo;
    const sb = await supabaseServer();
    /* treats_won and evaluated_at are left out: the database keeps every treat already given (R-14),
       and evaluated_at stays the first scoring time, which "prisijungė vėliau" compares with (R-18) */
    const { error } = await sb.from("evaluations").upsert({ day: d, scores: sc, bonus: bo });
    return error ? bad("Nepavyko išsaugoti vertinimo.") : { ok: true };
  });
}

/* the secret letter: torn into 24 pieces; the first save picks a random order, later edits keep it (#14) */
export async function saveLetter(text: string) {
  return run(async () => {
    await admin();
    const v = z
      .string()
      .max(LETTER_MAX * 2)
      .safeParse(text);
    if (!v.success) return bad(`Laiškas per ilgas: daugiausia ${LETTER_MAX} ženklų.`);
    const s = splitLetter(v.data);
    if (!s.ok) return bad(s.error);
    const sb = await supabaseServer();
    const { data: old, error: readError } = await sb.from("letter_pieces").select("piece,rank").order("piece");
    if (readError) return bad("Nepavyko išsaugoti laiško.");
    const ranks = ranksFor(
      old?.length ? old.map((r) => r.rank as number) : null,
      () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32,
    );
    const { error } = await sb
      .from("letter_pieces")
      .upsert(s.pieces.map((t, i) => ({ piece: i + 1, text: t, rank: ranks[i] })));
    return error ? bad("Nepavyko išsaugoti laiško.") : { ok: true };
  });
}

const Email = z.string().trim().toLowerCase().pipe(z.email());
const Name = z.string().trim().min(1).max(24);

export async function addMember(input: { email: string; name: string; plays: boolean; is_admin: boolean }) {
  return run(async () => {
    const f = await admin();
    const v = z.object({ email: Email, name: Name, plays: z.boolean(), is_admin: z.boolean() }).safeParse(input);
    if (!v.success) return bad("Patikrinkite vardą ir el. paštą.");
    const sb = await supabaseServer();
    const { error } = await sb.from("members").insert({ ...v.data, sort: f.members.length });
    if (error) return bad(error.code === "23505" ? "Toks el. paštas jau pridėtas." : "Nepavyko pridėti.");
    return { ok: true };
  });
}

export async function updateMember(
  id: string,
  input: { name: string; plays: boolean; is_admin: boolean; hidden: boolean; ai_tool?: AiTool },
) {
  return run(async () => {
    const f = await admin();
    /* parse the id first: a differently written uuid of the caller must still count as the caller */
    const uid = z.uuid().safeParse(id);
    if (!uid.success) return bad("Nepavyko išsaugoti.");
    const target = uid.data.toLowerCase();
    /* ai_tool is sent only when the admin changed it (R-36), so saving a name works before the column exists */
    const v = z
      .object({
        name: Name,
        plays: z.boolean(),
        is_admin: z.boolean(),
        hidden: z.boolean(),
        ai_tool: z.enum(["gemini", "chatgpt"]).optional(),
      })
      .safeParse(input);
    if (!v.success) return bad("Patikrinkite vardą.");
    if (target === f.me.id.toLowerCase() && (!v.data.is_admin || v.data.hidden))
      return bad("Savo administratoriaus teisių atimti negalima.");
    const sb = await supabaseServer();
    const { error } = await sb.from("members").update(v.data).eq("id", target);
    return error ? bad("Nepavyko išsaugoti.") : { ok: true };
  });
}

/* o: the row's name before this edit, so save_treats moves treats already won to the new name (#4) */
export async function saveTreats(treats: { n: string; q: number; o?: string }[]) {
  return run(async () => {
    await admin();
    const t = z
      .array(
        z.object({
          n: z.string().trim().min(1).max(60),
          q: z.number().int().min(0).max(99),
          o: z.string().max(60).optional(),
        }),
      )
      .max(60)
      .safeParse(treats);
    if (!t.success) return bad("Kiekvienas skanėstas turi pavadinimą (iki 60 ženklų) ir kiekį nuo 0 iki 99.");
    const sb = await supabaseServer();
    const { error } = await sb.rpc("save_treats", { items: t.data });
    return error ? bad(treatError(error.message)) : { ok: true };
  });
}

function treatError(m: string) {
  const dup = /^duplicate treat name (.+)$/.exec(m);
  if (dup) return `Skanėstas „${dup[1]}“ sąraše yra du kartus. Pavadinimai turi skirtis.`;
  const prev = /^duplicate previous treat name (.+)$/.exec(m);
  if (prev) return `Skanėstas „${prev[1]}“ pervadintas du kartus. Atnaujinkite puslapį ir bandykite dar kartą.`;
  const known: Record<string, string> = {
    "only an admin can save treats": "Skanėstus keisti gali tik administratorius.",
    "treats must be a list": "Netinkamas skanėstų sąrašas.",
    "too many treats": "Per daug skanėstų: daugiausia 60.",
    "treat name is empty": "Kiekvienas skanėstas turi turėti pavadinimą.",
    "treat name is longer than 60 characters": "Skanėsto pavadinimas per ilgas: daugiausia 60 ženklų.",
    "treat quantity must be a whole number from 0 to 99": "Kiekis turi būti sveikas skaičius nuo 0 iki 99.",
    "previous treat name must be text": "Netinkamas skanėstų sąrašas. Atnaujinkite puslapį ir bandykite dar kartą.",
  };
  return known[m] ?? "Nepavyko išsaugoti.";
}

export async function saveSettings(input: { skill_url: string; unlock_all: boolean }) {
  return run(async () => {
    await admin();
    const v = z
      .object({
        skill_url: z
          .string()
          .trim()
          .refine(
            (u) => u === "" || /^https:\/\/(gemini\.google\.com|g\.co)\//.test(u),
            "Nuoroda turi būti iš gemini.google.com",
          ),
        unlock_all: z.boolean(),
      })
      .safeParse(input);
    if (!v.success) return bad(v.error.issues[0]?.message ?? "Netinkami nustatymai.");
    const sb = await supabaseServer();
    const { error } = await sb
      .from("settings")
      .update({
        skill_url: v.data.skill_url || null,
        unlock_all: v.data.unlock_all,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    return error ? bad("Nepavyko išsaugoti.") : { ok: true };
  });
}

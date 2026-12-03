"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { UIMessage } from "ai";
import { getFamily } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { CR } from "@/lib/content";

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
  if (!f.me.is_admin) throw new Error("Tik administratorius gali tai daryti.");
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
  link: z.string().trim().max(500).refine((v) => v === "" || /^https:\/\//.test(v), "Nuoroda turi prasidėti https://"),
  what: z.string().trim().max(4000),
  prompt: z.string().trim().max(4000),
  bonus: z.boolean(),
  html: z.string().max(300000).nullable(),
});

export async function submitWork(day: number, input: z.input<typeof Work>) {
  return run(async () => {
    const f = await member();
    const d = Day.parse(day);
    const w = Work.safeParse(input);
    if (!w.success) return bad(w.error.issues[0]?.message ?? "Netinkami duomenys.");
    const v = w.data;
    if (!v.link && !v.what && !v.html) return bad("Įrašyk, ką sukūrei, arba pridėk nuorodą.");
    const sb = await supabaseServer();
    const { error } = await sb.from("submissions").upsert({
      day: d, member_id: f.me.id, link: v.link || null, what: v.what || null, prompt: v.prompt || null,
      bonus: v.bonus, html: v.html, submitted_at: new Date().toISOString(),
    });
    if (error) return bad(error.code === "42501" ? "Šios dienos pateikti nebegalima: ji įvertinta arba dar užrakinta." : "Nepavyko pateikti.");
    return { ok: true };
  });
}

/* a manual code change is kept in the chat, so the elf continues from the participant's version */
export async function saveCodeEdit(day: number, html: string) {
  return run(async () => {
    const f = await member();
    const d = Day.parse(day);
    const code = z.string().min(1).max(300000).parse(html);
    const sb = await supabaseServer();
    const { data, error } = await sb.from("chats").select("messages").eq("day", d).eq("member_id", f.me.id).maybeSingle();
    if (error) return bad("Nepavyko įkelti pokalbio.");
    const msg: UIMessage = {
      id: crypto.randomUUID(), role: "user", metadata: { edit: true },
      parts: [{ type: "text", text: "Aš pats ranka pakeičiau kodą. Dabartinė versija:\n```html\n" + code + "\n```" }],
    };
    const { error: e } = await sb.from("chats").upsert({ day: d, member_id: f.me.id, messages: [...((data?.messages ?? []) as UIMessage[]), msg], updated_at: new Date().toISOString() });
    if (e) return bad("Nepavyko išsaugoti kodo.");
    return { ok: true, value: msg.id };
  });
}

export async function clearChat(day: number) {
  return run(async () => {
    const f = await member();
    const sb = await supabaseServer();
    const { error } = await sb.from("chats").delete().eq("day", Day.parse(day)).eq("member_id", f.me.id);
    return error ? bad("Nepavyko išvalyti pokalbio.") : { ok: true };
  });
}

export async function spinWheel(day: number, winner: string) {
  return run(async () => {
    await member();
    const sb = await supabaseServer();
    const { data, error } = await sb.rpc("spin_wheel", { d: Day.parse(day), winner: z.uuid().parse(winner) });
    if (error) return bad(error.message === "no treats left" ? "Skanėstų sąraše nieko neliko." : "Nepavyko pasukti rato.");
    return { ok: true, value: String(data) };
  });
}

/* ---------------- admin ---------------- */

const Score = z.number().int().min(1).max(5);
export async function saveEvaluation(day: number, scores: Record<string, number[]>, bonus: Record<string, boolean>) {
  return run(async () => {
    await admin();
    const d = Day.parse(day);
    const sc = z.record(z.uuid(), z.array(Score).length(CR.length)).parse(scores);
    const bo = z.record(z.uuid(), z.boolean()).parse(bonus);
    if (!Object.keys(sc).length) return bad("Nėra ką vertinti.");
    const sb = await supabaseServer();
    /* re-scoring keeps treats already won, so nobody spins twice */
    const { data: old } = await sb.from("evaluations").select("treats_won").eq("day", d).maybeSingle();
    const { error } = await sb.from("evaluations").upsert({ day: d, scores: sc, bonus: bo, treats_won: old?.treats_won ?? {}, evaluated_at: new Date().toISOString() });
    return error ? bad("Nepavyko išsaugoti vertinimo.") : { ok: true };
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

export async function updateMember(id: string, input: { name: string; plays: boolean; is_admin: boolean; hidden: boolean }) {
  return run(async () => {
    const f = await admin();
    const v = z.object({ name: Name, plays: z.boolean(), is_admin: z.boolean(), hidden: z.boolean() }).safeParse(input);
    if (!v.success) return bad("Patikrinkite vardą.");
    if (id === f.me.id && (!v.data.is_admin || v.data.hidden)) return bad("Savo administratoriaus teisių atimti negalima.");
    const sb = await supabaseServer();
    const { error } = await sb.from("members").update(v.data).eq("id", z.uuid().parse(id));
    return error ? bad("Nepavyko išsaugoti.") : { ok: true };
  });
}

export async function saveTreats(treats: { n: string; q: number }[]) {
  return run(async () => {
    await admin();
    const t = z.array(z.object({ n: z.string().trim().min(1).max(60), q: z.number().int().min(0).max(99) })).max(60).safeParse(treats);
    if (!t.success) return bad("Kiekvienas skanėstas turi pavadinimą ir kiekį 0-99.");
    const sb = await supabaseServer();
    const { error } = await sb.from("settings").update({ treats: t.data, updated_at: new Date().toISOString() }).eq("id", 1);
    return error ? bad("Nepavyko išsaugoti.") : { ok: true };
  });
}

const ModelId = z.string().regex(/^[a-z0-9-]+\/[a-z0-9.\-]+$/, "Netinkamas modelis");
export async function saveSettings(input: {
  model: string; day_models: Record<string, string>; gemini_days: number[]; skill_url: string; unlock_all: boolean;
}) {
  return run(async () => {
    await admin();
    const v = z.object({
      model: ModelId,
      day_models: z.record(z.string().regex(/^([1-9]|1\d|2[0-4])$/), ModelId),
      gemini_days: z.array(Day).max(24),
      skill_url: z.string().trim().refine((u) => u === "" || /^https:\/\/(gemini\.google\.com|g\.co)\//.test(u), "Nuoroda turi būti iš gemini.google.com"),
      unlock_all: z.boolean(),
    }).safeParse(input);
    if (!v.success) return bad(v.error.issues[0]?.message ?? "Netinkami nustatymai.");
    const sb = await supabaseServer();
    const { error } = await sb.from("settings").update({
      ...v.data, gemini_days: [...new Set(v.data.gemini_days)].sort((a, b) => a - b), skill_url: v.data.skill_url || null, updated_at: new Date().toISOString(),
    }).eq("id", 1);
    return error ? bad("Nepavyko išsaugoti.") : { ok: true };
  });
}

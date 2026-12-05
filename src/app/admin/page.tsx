import Link from "next/link";
import { adminMembers, requireAdmin } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { D } from "@/lib/content";
import { handedIn, isScoredDay, notHandedIn, piecesBack, players, treatsGiven, treatsLeft, winners } from "@/lib/game";
import { gemText } from "@/lib/elf";
import type { Submission } from "@/lib/types";
import { HandedIn } from "@/components/HandedIn";
import { EvalForm } from "@/components/admin/EvalForm";
import { Members } from "@/components/admin/Members";
import { Treats } from "@/components/admin/Treats";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { LetterForm } from "@/components/admin/LetterForm";
import { ScrollToHash } from "@/components/admin/ScrollToHash";
import { getLetterText } from "@/lib/letter-data";

export default async function Admin({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const f = await requireAdmin();
  const focus = Number((await searchParams).d);
  const ps = players(f.members);
  const sb = await supabaseServer();
  const [{ data, error }, members, letter] = await Promise.all([
    sb.from("submissions").select("day,member_id,link,what,prompt,bonus,submitted_at,edited_at"),
    adminMembers(),
    getLetterText(),
  ]);
  if (error) throw new Error("Nepavyko įkelti pateikimų.");
  const subs = (data ?? []) as Submission[];

  /* R-34: days 1 to 5 are not scored, so they are not in the queue even if someone handed one in earlier */
  const days = [...new Set(subs.map((v) => v.day))].filter(isScoredDay).sort((a, b) => a - b);
  const waiting = days.filter((d) => !f.evals.some((e) => e.day === d));
  const scored = days.filter((d) => f.evals.some((e) => e.day === d));
  const left = Object.fromEntries(treatsLeft(f.settings.treats, f.evals).map((t) => [t.n, t.left]));
  const nm = (id: string) => f.members.find((m) => m.id === id)?.name ?? "";

  const dayBlock = (d: number) => {
    const e = f.evals.find((v) => v.day === d);
    const win = winners(e, d, ps, f.status);
    const given = treatsGiven(e, f.members);
    return (
      <div className="qd" id={`d${d}`} key={d}>
        <h3>
          <Link href={`/diena/${d}`}>
            {d}. {D[d - 1].t}
          </Link>
        </h3>
        {e && (
          <div className="published" style={{ display: "grid", gap: 4 }}>
            <p className="ok" style={{ margin: 0 }}>
              <b>
                Paskelbta.{" "}
                {win.length
                  ? D[d - 1].team
                    ? "Komanda laimėjo kartu."
                    : `Dienos laimėjo: ${win.map(nm).join(", ")}.`
                  : "Šią dieną niekas nelaimėjo."}
              </b>
            </p>
            {given.length > 0 ? (
              <>
                <p style={{ margin: 0 }}>
                  Jau išdalinti skanėstai: {given.map((g) => `${g.name} - ${g.treat}`).join(", ")}. Jie lieka gavusiems.
                </p>
                <p className="note" style={{ margin: 0 }}>
                  {e.treats_closed
                    ? "Ši diena jau buvo vertinta iš naujo: ratas šiai dienai uždarytas, niekas jo nebesuka."
                    : "Jei pakeisite balus ar premiją, šią dieną ratas nebebus sukamas: nauji skanėstai nebus dalinami."}
                </p>
              </>
            ) : (
              win.length > 0 && (
                <p className="note" style={{ margin: 0 }}>
                  Ratas dar nesuktas: jį galima sukti dienos puslapyje.
                </p>
              )
            )}
          </div>
        )}
        <div className="two">
          {ps.map((m) => {
            const v = subs.find((x) => x.day === d && x.member_id === m.id);
            return (
              <div key={m.id} className="box mini">
                <h3>{m.name}</h3>
                {!v ? (
                  <p className="note" style={{ margin: 0 }}>
                    Nepateikė
                  </p>
                ) : (
                  <>
                    <HandedIn at={v.submitted_at} edited={v.edited_at} bonus={v.bonus} />
                    {v.link && /^https:\/\//.test(v.link) && (
                      <a href={v.link} target="_blank" rel="noopener noreferrer">
                        Atidaryti darbą
                      </a>
                    )}
                    {v.what && <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{v.what}</p>}
                    {v.prompt && (
                      <p className="note" style={{ margin: 0 }}>
                        Žinutė Gemini: {v.prompt}
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        <EvalForm
          day={d}
          prev={e && { scores: e.scores, bonus: e.bonus }}
          absent={notHandedIn(d, ps, f.status).map((m) => m.name)}
          who={ps.map((m) => ({
            id: m.id,
            name: m.name,
            handed: handedIn(f.status, d, m.id),
            bonus: subs.some((x) => x.day === d && x.member_id === m.id && x.bonus),
          }))}
        />
      </div>
    );
  };

  return (
    <section className="band" aria-label="Admin">
      <div className="wrap" style={{ display: "grid", gap: 18 }}>
        <ScrollToHash key={focus || 0} />
        <h2 style={{ margin: 0 }}>Admin</h2>
        <section className="box adm">
          <div className="queue">
            <h3>Vertinimo eilė{waiting.length ? ` (${waiting.length})` : ""}</h3>
            {waiting.length ? (
              waiting.map(dayBlock)
            ) : (
              <p className="note">Viskas įvertinta. Laimėtojai suka ratą dienos puslapyje.</p>
            )}
            {scored.length > 0 && (
              <details open={scored.includes(focus)}>
                <summary>
                  <b>Įvertintos dienos ({scored.length})</b>
                </summary>
                <div className="queue" style={{ marginTop: 12 }}>
                  {scored.map(dayBlock)}
                </div>
              </details>
            )}
          </div>
        </section>
        <div className="agrid">
          <Members members={members} meId={f.me.id} />
          <Treats treats={f.settings.treats} left={left} />
          <SettingsForm s={f.settings} skillText={gemText()} />
          <LetterForm text={letter} revealed={piecesBack(f.evals.length)} />
        </div>
      </div>
    </section>
  );
}

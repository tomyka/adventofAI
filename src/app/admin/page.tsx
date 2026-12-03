import Link from "next/link";
import { requireAdmin } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { D } from "@/lib/content";
import { handedIn, players, treatsLeft } from "@/lib/game";
import { fmtTime } from "@/lib/dates";
import { gemText } from "@/lib/elf";
import type { Submission } from "@/lib/types";
import { EvalForm } from "@/components/admin/EvalForm";
import { Members } from "@/components/admin/Members";
import { Treats } from "@/components/admin/Treats";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { LetterForm } from "@/components/admin/LetterForm";
import { getLetterText } from "@/lib/letter-data";

export default async function Admin({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const f = await requireAdmin();
  const focus = Number((await searchParams).d);
  const ps = players(f.members);
  const sb = await supabaseServer();
  const { data, error } = await sb.from("submissions").select("day,member_id,link,what,prompt,bonus,submitted_at");
  if (error) throw new Error("Nepavyko įkelti pateikimų.");
  const subs = (data ?? []) as Submission[];
  const letter = await getLetterText();

  const days = [...new Set(subs.map((v) => v.day))].sort((a, b) => a - b);
  const waiting = days.filter((d) => !f.evals.some((e) => e.day === d));
  const scored = days.filter((d) => f.evals.some((e) => e.day === d));
  const left = Object.fromEntries(treatsLeft(f.settings.treats, f.evals).map((t) => [t.n, t.left]));

  const dayBlock = (d: number) => {
    const e = f.evals.find((v) => v.day === d);
    return (
      <div className="qd" id={`d${d}`} key={d}>
        <h3>
          <Link href={`/diena/${d}`}>
            {d}. {D[d - 1].t}
          </Link>
        </h3>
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
                    <p className="ok" style={{ margin: 0 }}>
                      Pateikta {fmtTime(v.submitted_at)}
                      {v.bonus ? " · su premija" : ""}
                    </p>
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
        <h2 style={{ margin: 0 }}>Admin</h2>
        <section className="box adm">
          <div className="queue">
            <h3>Vertinimo eilė{waiting.length ? ` (${waiting.length})` : ""}</h3>
            {waiting.length ? (
              waiting.map(dayBlock)
            ) : (
              <p className="note">Viskas įvertinta. Nugalėtojai suka ratą dienos lange.</p>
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
          <Members members={f.members} meId={f.me.id} />
          <Treats treats={f.settings.treats} left={left} />
          <SettingsForm s={f.settings} skillText={gemText()} />
          <LetterForm text={letter} revealed={f.evals.length} />
        </div>
      </div>
    </section>
  );
}

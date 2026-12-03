import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireMember } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { CATS, D } from "@/lib/content";
import { dayOpen, handedIn, players, score, todayDay, treatsLeft, winners } from "@/lib/game";
import { WK, fmtTime, weekday } from "@/lib/dates";
import { dayText } from "@/lib/elf";
import type { Submission } from "@/lib/types";
import { GeminiPanel } from "@/components/GeminiPanel";
import { SubmitBox } from "@/components/SubmitBox";
import { Wheel } from "@/components/Wheel";

const GEMAPP = "https://gemini.google.com/app";

export default async function DayPage({ params }: { params: Promise<{ d: string }> }) {
  const { d: raw } = await params;
  const d = Number(raw);
  if (!Number.isInteger(d) || d < 1 || d > 24) notFound();
  const f = await requireMember();
  const s = f.settings,
    now = new Date();
  if (!dayOpen(d, s, now)) redirect("/");
  const x = D[d - 1],
    ps = players(f.members),
    e = f.evals.find((v) => v.day === d),
    t = todayDay(s, now);
  const me = f.me,
    plays = me.plays && !me.hidden;

  /* the database returns other people's work only once the day is scored */
  const sb = await supabaseServer();
  const subs = await sb.from("submissions").select("day,member_id,link,what,prompt,bonus,submitted_at").eq("day", d);
  if (subs.error) throw new Error("Nepavyko įkelti dienos.");
  const byId = new Map(((subs.data ?? []) as Submission[]).map((v) => [v.member_id, v]));
  const mine = byId.get(me.id) ?? null;
  const w = weekday(s.season_year, d);

  const dayList = (
    <nav className="dlist" aria-label="Dienos">
      <Link className="dl" href="/" style={{ gridTemplateColumns: "auto", color: "var(--mut)" }}>
        Grįžti į šiandieną
      </Link>
      {D.map((y, i) => {
        const n = i + 1;
        if (!dayOpen(n, s, now))
          return (
            <span key={n} className="dl lock">
              <b>{n}</b>
              <span>
                {WK[weekday(s.season_year, n)]}, gruod. {n}
              </span>
              <i />
            </span>
          );
        const won = winners(
          f.evals.find((v) => v.day === n),
          n,
          ps,
          f.status,
        ).includes(me.id);
        return (
          <Link
            key={n}
            className={"dl" + (n === d ? " on" : "") + (n === t ? " t" : "")}
            href={`/diena/${n}`}
            aria-current={n === d ? "page" : undefined}
            title={`${n}. ${y.t}`}
          >
            <b>{n}</b>
            <span>{y.t}</span>
            <i className={won ? "w" : handedIn(f.status, n, me.id) ? "s" : ""} />
          </Link>
        );
      })}
    </nav>
  );

  const task = (
    <div className="taskd">
      <div className="dhead">
        <span className="tag" style={{ justifySelf: "start" }}>
          {CATS[x.c][0]}
          {x.team ? " · visi laimi kartu" : ""}
          {x.dbl ? " · dvigubi taškai" : ""}
        </span>
        <h2>
          {d}. {x.t}
        </h2>
        <span className="meta">
          {WK[w]}, gruodžio {d} · apie {x.m} min.
        </span>
      </div>
      <div className="taskb">
        <p className="task" style={{ margin: 0 }}>
          <b>Užduotis:</b> {x.k}
        </p>
        <div className="goal">
          <p>
            <b>Pateik dešinėje:</b> {x.r}
          </p>
          <p>
            <b>Premija +2:</b> {x.b}
          </p>
        </div>
      </div>
    </div>
  );

  const view = (v: Submission) => (
    <>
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
  );

  const others = ps.filter((m) => m.id !== me.id);
  const L = treatsLeft(s.treats, f.evals).filter((v) => v.left > 0);
  const win = winners(e, d, ps, f.status);
  const nm = (id: string) => ps.find((m) => m.id === id)?.name ?? "";
  const handed = ps.filter((m) => handedIn(f.status, d, m.id)).length;

  return (
    <section className="view day" aria-label="Kurti">
      {dayList}
      <div className="dmain">
        {task}
        <div className="chat">
          {!plays ? (
            <div className="cnote">
              <p>Tu šiame kalendoriuje nedalyvauji, tik vertini.</p>
            </div>
          ) : e ? (
            <div className="cnote">
              <p>Ši diena jau įvertinta. Rezultatas dešinėje.</p>
            </div>
          ) : (
            <GeminiPanel text={dayText(d, me.name)} url={s.skill_url || GEMAPP} />
          )}
        </div>
      </div>
      <div className="dpv">
        <div className="dres">
          <p className="sec">Pateikimai</p>
          <div style={{ display: "grid", gap: 12 }}>
            {plays &&
              (mine ? (
                <div className="box" style={{ display: "grid", gap: 8 }}>
                  <h3>{me.name}</h3>
                  <p className="ok" style={{ margin: 0 }}>
                    Pateikta {fmtTime(mine.submitted_at)}
                    {mine.bonus ? " · su premija" : ""}
                  </p>
                  {view(mine)}
                  {!e && <SubmitBox day={d} name={me.name} hint={x.r} mine={mine} editing={false} />}
                </div>
              ) : (
                !e && <SubmitBox day={d} name={me.name} hint={x.r} mine={null} editing />
              ))}
            {others.length > 0 && (
              <>
                <p className="sec">{plays ? "Kiti" : "Dalyviai"}</p>
                <div className="two">
                  {others.map((m) => {
                    const st = f.status.find((v) => v.day === d && v.member_id === m.id),
                      v = byId.get(m.id);
                    return (
                      <div key={m.id} className="box mini">
                        <h3>{m.name}</h3>
                        {!st ? (
                          <p className="note" style={{ margin: 0 }}>
                            Dar nepateikė
                          </p>
                        ) : (
                          <>
                            <p className="ok" style={{ margin: 0 }}>
                              Pateikta {fmtTime(st.submitted_at)}
                              {st.bonus ? " · su premija" : ""}
                            </p>
                            {v ? (
                              view(v)
                            ) : (
                              <p className="note" style={{ margin: 0 }}>
                                Darbas paslėptas iki vertinimo.
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          <p className="sec">Rezultatas</p>
          {e ? (
            <div className="win">
              <div className="big">
                {win.length
                  ? win.length > 1
                    ? x.team
                      ? "Komanda laimėjo!"
                      : "Lygiosios! Laimi " + win.map(nm).join(" ir ")
                    : "Dienos nugalėtojas: " + nm(win[0])
                  : "Šiandien nugalėtojo nėra"}
              </div>
              <div>
                {ps.map((m) => `${m.name}: ${score(e, d, m.id, f.status)} tšk.`).join(" · ")}
                {x.dbl ? " (dvigubi)" : ""}
              </div>
              {win.map((id) =>
                e.treats_won[id] ? (
                  <div key={id}>
                    {nm(id)} laimėjo: <b>{e.treats_won[id]}</b>
                  </div>
                ) : id === me.id || me.is_admin ? (
                  <Wheel key={id} day={d} winner={id} name={nm(id)} names={L.map((v) => v.n)} />
                ) : (
                  <span key={id}>Laukiam, kol {nm(id)} pasuks skanėstų ratą.</span>
                ),
              )}
              {me.is_admin && (
                <Link className="btn" href={`/admin?d=${d}#d${d}`}>
                  Vertinti iš naujo
                </Link>
              )}
            </div>
          ) : (
            <p className="note" style={{ margin: 0 }}>
              {handed < ps.length ? `Pateikė ${handed} iš ${ps.length}. ` : "Visi pateikė. "}
              {me.is_admin ? <Link href={`/admin?d=${d}#d${d}`}>Vertinti</Link> : "Vertina tėvai."}
            </p>
          )}
          <div className="foot">
            {d > 1 && dayOpen(d - 1, s, now) ? (
              <Link className="btn" href={`/diena/${d - 1}`}>
                Ankstesnė diena
              </Link>
            ) : (
              <span />
            )}
            {d < 24 && dayOpen(d + 1, s, now) && (
              <Link className="btn" href={`/diena/${d + 1}`}>
                Kita diena
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/family";
import { supabaseServer } from "@/lib/supabase/server";
import { CR, D } from "@/lib/content";
import {
  BONUS,
  bonusPoints,
  catchUpDays,
  dayOpen,
  dayUnlocked,
  finishWord,
  handInOpen,
  handedIn,
  isPlayer,
  isScoredDay,
  joinedLater,
  place,
  players,
  score,
  spinOpen,
  taskFor,
  todayDay,
  treatsGiven,
  treatsLeft,
  winners,
} from "@/lib/game";
import { WK, weekday } from "@/lib/dates";
import { dayText } from "@/lib/elf";
import { TOOLS, forTool } from "@/lib/tool";
import type { Member, Submission } from "@/lib/types";
import { DayListScroll } from "@/components/DayListScroll";
import { TaskDetails } from "@/components/TaskDetails";
import { GeminiPanel } from "@/components/GeminiPanel";
import { DoneButton } from "@/components/DoneButton";
import { HandedIn } from "@/components/HandedIn";
import { SubmitBox } from "@/components/SubmitBox";
import { Wheel } from "@/components/Wheel";

export default async function DayPage({ params }: { params: Promise<{ d: string }> }) {
  const { d: raw } = await params;
  const d = Number(raw);
  if (!/^\d+$/.test(raw) || d < 1 || d > 24) notFound();
  const f = await requireMember();
  const s = f.settings,
    now = new Date(),
    t = todayDay(s, now),
    me = f.me,
    ps = players(f.members),
    plays = isPlayer(me);
  /* R-36: the admin's shared Gemini helper is only for Gemini players; a ChatGPT player opens ChatGPT */
  const toolUrl = me.ai_tool === "gemini" ? s.skill_url || TOOLS.gemini.url : TOOLS[me.ai_tool].url;
  /* R-33: a day opens by its date AND when the day before is done; someone who does not play has nothing to hand in,
     so for them only the date counts. `todo` is the first day this person can hand in now. */
  const locked = (n: number) => (plays ? !dayUnlocked(n, s, now, f.evals, f.status, me.id) : !dayOpen(n, s, now));
  const todo = plays ? catchUpDays(s, now, f.evals, f.status, me.id)[0] : undefined;

  const dayList = (
    <nav className="dlist" aria-label="Dienos">
      <Link className="dl" href="/" style={{ gridTemplateColumns: "auto", color: "var(--mut)" }}>
        Grįžti į šiandieną
      </Link>
      {D.map((y, i) => {
        const n = i + 1;
        /* a locked day is a link too: its page says when it opens, or which day to do first */
        if (locked(n))
          return (
            <Link
              key={n}
              className={"dl lock" + (n === d ? " on" : "")}
              href={`/diena/${n}`}
              aria-current={n === d ? "page" : undefined}
              title={dayOpen(n, s, now) ? `Pirma ${finishWord(n - 1)} ${n - 1}-ą dieną` : `Atsidarys gruodžio ${n} d.`}
            >
              <b>{n}</b>
              <span>
                {WK[weekday(s.season_year, n)]}, gruod. {n}
              </span>
              <i />
            </Link>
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
            title={`${n}. ${forTool(y.t, me.ai_tool)}`}
          >
            <b>{n}</b>
            <span>{forTool(y.t, me.ai_tool)}</span>
            <i className={won ? "w" : handedIn(f.status, n, me.id) ? "s" : ""} />{" "}
          </Link>
        );
      })}
      <DayListScroll day={d} />
    </nav>
  );

  if (locked(d)) {
    /* its date has not come, or (R-33) the date has come but the day before is not done */
    const byDate = !dayOpen(d, s, now);
    return (
      <section className="view day" aria-label="Kurti">
        {dayList}
        <div className="dmain">
          {/* R-25: an admin prepares ahead, so an admin reads the task of a locked day; nobody can hand in yet */}
          {f.admin && (
            <>
              <p className="note admin-only" style={{ margin: "12px 0" }}>
                {byDate
                  ? `Ši diena dalyviams atsidarys gruodžio ${d} d. Iki tol užduotį mato tik administratoriai.`
                  : `Šią dieną galima pateikti tik pateikus ${d - 1}-ą dieną. Iki tol užduotį mato tik administratoriai.`}
              </p>
              <TaskDetails day={d} seasonYear={s.season_year} memberId={me.id} tool={me.ai_tool} canEdit={false} />
            </>
          )}
          {!f.admin && (
            <div className="box locked" style={{ display: "grid", gap: 12, justifyItems: "start" }}>
              <h2 style={{ margin: 0 }}>{d} diena dar užrakinta</h2>
              <p style={{ margin: 0 }}>
                {byDate
                  ? `Ši diena atsidarys gruodžio ${d} d. Iki tol užduoties dar nematyti.`
                  : `Pirma ${finishWord(d - 1)} ${d - 1}-ą dieną, tada ši diena atsidarys. Dienos atsidaro po vieną.`}
              </p>
              <Link className="btn fill" href={byDate || todo === undefined ? "/" : `/diena/${todo}`}>
                {byDate || todo === undefined ? "Grįžti į šiandieną" : `Eiti į ${todo}-ą dieną`}
              </Link>
            </div>
          )}
        </div>
      </section>
    );
  }

  /* R-34: days 1 to 5 are the task only: no hand-in, no scoring, no column with other players' work */
  if (!isScoredDay(d))
    return (
      <section className="view day free" aria-label="Kurti">
        {dayList}
        <div className="dmain">
          <TaskDetails day={d} seasonYear={s.season_year} memberId={me.id} tool={me.ai_tool} canEdit={false} />
          <div className="chat">
            {plays ? (
              <>
                <GeminiPanel
                  text={dayText(d, me.name, me.id, s.season_year, me.ai_tool)}
                  url={toolUrl}
                  scored={false}
                  tool={me.ai_tool}
                />
                {handedIn(f.status, d, me.id) ? (
                  <div className="cnote">
                    <p className="ok">
                      <b>Ši diena atlikta.</b>
                    </p>
                    {dayOpen(d + 1, s, now) ? (
                      <Link className="btn fill" href={`/diena/${d + 1}`}>
                        Eiti į {d + 1}-ą dieną
                      </Link>
                    ) : (
                      <p>Kita diena atsidarys gruodžio {d + 1} d.</p>
                    )}
                  </div>
                ) : (
                  <DoneButton day={d} />
                )}
              </>
            ) : (
              <div className="cnote">
                <p>Tu šiame kalendoriuje nedalyvauji, tik vertini.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    );

  const x = taskFor(d, me.id, s.season_year, me.ai_tool),
    e = f.evals.find((v) => v.day === d),
    canEdit = handInOpen(d, s, now, f.evals);

  /* the database returns other people's work only once the day is scored (an admin sees it all, R-15) */
  const sb = await supabaseServer();
  const subs = await sb
    .from("submissions")
    .select("day,member_id,link,what,prompt,bonus,submitted_at,edited_at")
    .eq("day", d);
  if (subs.error) throw new Error("Nepavyko įkelti dienos.");
  const byId = new Map(((subs.data ?? []) as Submission[]).map((v) => [v.member_id, v]));
  const mine = byId.get(me.id) ?? null;

  const task = <TaskDetails day={d} seasonYear={s.season_year} memberId={me.id} tool={me.ai_tool} canEdit={canEdit} />;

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
          Pirma žinutė: {v.prompt}
        </p>
      )}
    </>
  );

  const win = winners(e, d, ps, f.status);
  const nm = (id: string) => f.members.find((m) => m.id === id)?.name ?? "";
  const late = (m: Member) => joinedLater(m, e, handedIn(f.status, d, m.id));

  /* after scoring everyone sees why: points per criterion and the bonus (#6) */
  const result = (id: string) => {
    const sc = e?.scores[id];
    if (!e || !sc) return null;
    const pl = place(e, d, id, ps, f.status);
    return (
      <div className="scorebox" style={{ display: "grid", gap: 4 }}>
        <p style={{ margin: 0 }}>
          <b>{score(e, d, id, f.status)} tšk.</b>
          {x.dbl ? " (dvigubi taškai)" : ""}
          {!x.team && pl ? ` · ${pl} vieta` : ""}
          {win.includes(id) ? " · laimėjo dieną" : ""}
        </p>
        <dl className="crit-scores" style={{ margin: 0 }}>
          {CR.map((c, i) => (
            <div key={c}>
              <dt>{c}</dt>
              <dd>{sc[i]}</dd>
            </div>
          ))}
          <div>
            <dt>Premija</dt>
            <dd>{e.bonus[id] ? `+${BONUS}` : "ne"}</dd>
          </div>
        </dl>
      </div>
    );
  };

  const others = ps.filter((m) => m.id !== me.id);
  const L = treatsLeft(s.treats, f.evals).filter((v) => v.left > 0);
  const handed = ps.filter((m) => handedIn(f.status, d, m.id)).length;
  const given = treatsGiven(e, f.members);
  const adminSeesEarly = f.admin && !e && others.some((m) => byId.has(m.id));

  const own = !plays ? null : mine || canEdit ? (
    <SubmitBox day={d} name={me.name} hint={x.r} bonusPts={bonusPoints(d)} mine={mine} canEdit={canEdit}>
      {mine && <HandedIn at={mine.submitted_at} edited={mine.edited_at} bonus={mine.bonus} />}
      {mine && view(mine)}
      {result(me.id)}
    </SubmitBox>
  ) : (
    <div className="box own" style={{ display: "grid", gap: 8 }}>
      <h3>
        {me.name} <span className="tag you">Tu</span>
      </h3>
      <p className="note" style={{ margin: 0 }}>
        {late(me)
          ? "Prisijungei vėliau, todėl ši diena tau neskaičiuojama."
          : "Šios dienos nepateikei, o ji jau įvertinta."}
      </p>
    </div>
  );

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
              <p>Ši diena jau įvertinta. Taškus ir laimėtoją rasi skiltyje „Rezultatas“.</p>
            </div>
          ) : (
            <GeminiPanel
              text={dayText(d, me.name, me.id, s.season_year, me.ai_tool)}
              url={toolUrl}
              scored
              tool={me.ai_tool}
            />
          )}
        </div>
      </div>
      <div className="dpv">
        <div className="dres">
          <p className="sec">Pateikimai</p>
          <div style={{ display: "grid", gap: 12 }}>
            {own}
            {others.length > 0 && (
              <>
                <p className="sec">{plays ? "Kiti" : "Dalyviai"}</p>
                {adminSeesEarly && (
                  <p className="note admin-only" style={{ margin: 0 }}>
                    Tik tu tai matai, nes tvarkai kalendorių. Kiti pamatys po vertinimo.
                  </p>
                )}
                <div className="two">
                  {others.map((m) => {
                    const st = f.status.find((v) => v.day === d && v.member_id === m.id),
                      v = byId.get(m.id);
                    return (
                      <div key={m.id} className="box mini">
                        <h3>{m.name}</h3>
                        {!st ? (
                          <p className="note" style={{ margin: 0 }}>
                            {late(m) ? "Prisijungė vėliau" : e ? "Nepateikė" : "Dar nepateikė"}
                          </p>
                        ) : (
                          <>
                            <HandedIn at={st.submitted_at} edited={st.edited_at} bonus={st.bonus} />
                            {v ? (
                              view(v)
                            ) : (
                              <p className="note" style={{ margin: 0 }}>
                                Darbas paslėptas iki vertinimo.
                              </p>
                            )}
                            {result(m.id)}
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
                      : "Lygiosios! Laimėjo " + win.map(nm).join(" ir ")
                    : "Dienos laimėjo: " + nm(win[0])
                  : "Šią dieną niekas nelaimėjo"}
              </div>
              <div>
                {ps
                  .map((m) => `${m.name}: ${late(m) ? "prisijungė vėliau" : `${score(e, d, m.id, f.status)} tšk.`}`)
                  .join(" · ")}
                {x.dbl ? " (dvigubi)" : ""}
              </div>
              {given.map((g) => (
                <div key={g.id}>
                  {g.name} gavo skanėstą: <b>{g.treat}</b>
                </div>
              ))}
              {win
                .filter((id) => !e.treats_won[id])
                .map((id) =>
                  !spinOpen(e, id) ? (
                    <span key={id}>{nm(id)}: po naujo vertinimo šią dieną ratas nebesukamas.</span>
                  ) : id === me.id || f.admin ? (
                    <Wheel
                      key={id}
                      day={d}
                      winner={id}
                      name={nm(id)}
                      names={L.map((v) => v.n)}
                      forOther={id !== me.id}
                    />
                  ) : (
                    <span key={id}>Laukiam, kol {nm(id)} pasuks skanėstų ratą.</span>
                  ),
                )}
              {f.admin && (
                <Link className="btn" href={`/admin?d=${d}#d${d}`}>
                  Vertinti iš naujo
                </Link>
              )}
            </div>
          ) : (
            <p className="note" style={{ margin: 0 }}>
              {handed < ps.length ? `Pateikė ${handed} iš ${ps.length}. ` : "Visi pateikė. "}
              {f.admin ? <Link href={`/admin?d=${d}#d${d}`}>Vertinti</Link> : "Vertina tėvai."}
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
            {d < 24 && !locked(d + 1) && (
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

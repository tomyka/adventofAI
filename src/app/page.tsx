import Link from "next/link";
import { getFamily, requireMember } from "@/lib/family";
import { CATS, D, ELVES, ST } from "@/lib/content";
import {
  catchUpDays,
  dayOpen,
  dayUnlocked,
  finishWord,
  FIRST_SCORED_DAY,
  handedIn,
  isPlayer,
  isScoredDay,
  joinedLater,
  piecesBack,
  players,
  score,
  taskFor,
  TEAM_DAY,
  todayDay,
  winners,
  vilniusDate,
} from "@/lib/game";
import { WK, weekday } from "@/lib/dates";
import { Avatar } from "@/components/Avatar";
import { ElfMini } from "@/components/ElfMini";
import { Snow } from "@/components/Snow";
import { Letter } from "@/components/Letter";
import { TOOLS, forTool } from "@/lib/tool";
import { getRevealed } from "@/lib/letter-data";
import { Welcome } from "@/components/Welcome";

export default async function Home() {
  /* signed-out visitors meet the calendar here before they sign in */
  if (!(await getFamily())) return <Welcome />;
  const f = await requireMember();
  const now = new Date(),
    s = f.settings,
    t = todayDay(s, now),
    ps = players(f.members);
  const ev = (d: number) => f.evals.find((e) => e.day === d);
  const stats = new Map(
    ps.map((m) => {
      let p = 0,
        w = 0,
        tr = 0;
      for (const e of f.evals) {
        p += score(e, e.day, m.id, f.status);
        if (winners(e, e.day, ps, f.status).includes(m.id)) w++;
        if (e.treats_won[m.id]) tr++;
      }
      return [m.id, { p, w, tr }];
    }),
  );
  const top = Math.max(0, ...[...stats.values()].map((x) => x.p));
  const leaders = ps.filter((m) => stats.get(m.id)!.p === top);
  const lead = top > 0 && leaders.length === 1 ? leaders[0].id : null;

  const vt = vilniusDate(now),
    isToday = vt.m === 12 && vt.d === t;

  let last = 0;
  for (let d = t; d >= 1; d--)
    if (winners(ev(d), d, ps, f.status).length) {
      last = d;
      break;
    }
  const lastWin = last
    ? winners(ev(last), last, ps, f.status)
        .map((id) => {
          const m = ps.find((x) => x.id === id)!,
            tr = ev(last)!.treats_won[id];
          return m.name + (tr ? ` (${tr})` : "");
        })
        .join(", ")
    : "";

  const x = t ? taskFor(t, f.me.id, s.season_year, f.me.ai_tool) : null,
    e = t ? ev(t) : undefined,
    win = t ? winners(e, t, ps, f.status) : [];
  const state = (m: (typeof ps)[number]) =>
    win.includes(m.id) ? (
      <span className="w">laimėjo dieną</span>
    ) : handedIn(f.status, t, m.id) ? (
      <span className="s">pateikė{e ? "" : ", laukia vertinimo"}</span>
    ) : joinedLater(m, e, false) ? (
      "prisijungė vėliau"
    ) : e ? (
      "nepateikė"
    ) : (
      "dar nepateikė"
    );
  const mine = t ? handedIn(f.status, t, f.me.id) : false;
  /* R-34: days 1 to 5 are the task only: nothing to hand in, nobody scored */
  const scoredToday = isScoredDay(t);
  const plays = isPlayer(f.me);
  /* R-33: days go one by one. `todo` is the first day this person can hand in now; a day takes hand-ins until it is scored */
  const todo = plays ? catchUpDays(s, now, f.evals, f.status, f.me.id)[0] : undefined;
  const catchUp = plays ? catchUpDays(s, now, f.evals, f.status, f.me.id).filter((d) => d !== t) : [];
  /* a day this person cannot open yet: its date, or the day before is not done */
  const locked = (d: number) => (plays ? !dayUnlocked(d, s, now, f.evals, f.status, f.me.id) : !dayOpen(d, s, now));
  const behind = todo !== undefined && todo < t;

  return (
    <section className="view home" aria-label="Šiandien">
      <div className="hgrid">
        <div className="today">
          <Snow />
          {!x ? (
            <>
              <p className="kick">Netrukus</p>
              <h2>Kalendorius prasidės gruodžio 1</h2>
              <p>Pirmą dieną elfai lauks prie pirmosios užduoties.</p>
            </>
          ) : (
            <>
              <p className="kick">
                {t} diena{isToday ? " · šiandien" : ""} · {CATS[x.c][0]} · apie {x.m} min.
                {x.team ? " · visi laimi kartu" : ""}
                {x.dbl ? " · dvigubi taškai" : ""}
              </p>
              <h2>{x.t}</h2>
              {/* the start button sits right under the title, so it stays above the fold on a small screen */}
              <div className="acts">
                {plays && (
                  <Link className="btn fill big" href={`/diena/${behind ? todo : t}`}>
                    {behind
                      ? `Pirmiausia ${finishWord(todo)} ${todo}-ą dieną`
                      : mine || !scoredToday
                        ? "Atidaryti užduotį"
                        : "Pradėti kurti"}
                  </Link>
                )}
                {last > 0 && (
                  <span>
                    Gruodžio {last} d. laimėjo: <b>{lastWin}</b>
                  </span>
                )}
              </div>
              <div className="quote">
                <ElfMini i={ST[t - 1][0]} />
                <p>
                  <b>
                    <span className="ai">AI</span>
                    {ELVES[ST[t - 1][0]].n}:
                  </b>{" "}
                  „{forTool(ST[t - 1][1], f.me.ai_tool)}“
                </p>
              </div>
              <p>
                <b>Užduotis:</b> {x.k}
              </p>
              {scoredToday && (
                <p>
                  <b>Pateik:</b> {x.r}
                </p>
              )}
              {behind && (
                <p className="note">
                  Šiandienos dienos užduotį galėsi daryti, kai {isScoredDay(todo) ? "pateiksi" : "atliksi"} {todo}-ą
                  dieną. Dienos atsidaro po vieną.
                </p>
              )}
              {catchUp.length > 0 && (
                <p className="catchup">
                  <b>
                    {catchUp.every((d) => !isScoredDay(d))
                      ? catchUp.length === 1
                        ? "Dar gali atlikti dieną:"
                        : "Dar gali atlikti dienas:"
                      : catchUp.length === 1
                        ? "Dar gali pateikti dieną:"
                        : "Dar gali pateikti dienas:"}
                  </b>{" "}
                  {catchUp.map((d, i) => (
                    <span key={d}>
                      {i > 0 && ", "}
                      <Link href={`/diena/${d}`} aria-label={`${d} diena`}>
                        {d}
                      </Link>
                    </span>
                  ))}
                  {catchUp.some(isScoredDay) ? ". Dieną galima pateikti, kol tėvai jos neįvertino." : "."}
                </p>
              )}
            </>
          )}
        </div>
        <div className="cal">
          <Snow />
          <div className="shead">
            <h3>24 dienos</h3>
            <span className="note">
              Žalia raidė: pateikė. Aukso raidė: laimėjo dieną. Aukso juosta apačioje: savaitgalis.
            </span>
          </div>
          <div className="strip">
            {D.map((d0, i) => {
              const d = i + 1,
                w = weekday(s.season_year, d),
                we = w === 0 || w === 6 ? " we" : "";
              /* a locked day is a link too: its page says when it opens, or which day to do first */
              if (locked(d))
                return (
                  <Link
                    key={d}
                    className={"sd lock" + we}
                    href={`/diena/${d}`}
                    title={
                      dayOpen(d, s, now)
                        ? `${WK[w]}, gruodžio ${d}: pirma ${finishWord(d - 1)} ${d - 1}-ą dieną`
                        : `${WK[w]}, gruodžio ${d}: dar užrakinta`
                    }
                  >
                    <b>{d}</b>
                  </Link>
                );
              const ww = winners(ev(d), d, ps, f.status);
              return (
                <Link
                  key={d}
                  className={"sd" + (d === t ? " t" : "") + (ww.length ? " won" : "") + we}
                  href={`/diena/${d}`}
                  title={`${d}. ${forTool(d0.t, f.me.ai_tool)}`}
                >
                  <b>{d}</b>
                  <span>
                    {ps
                      .filter((m) => handedIn(f.status, d, m.id))
                      .map((m) => (
                        <i key={m.id} className={ww.includes(m.id) ? "w" : ""} title={m.name}>
                          {m.name.charAt(0).toUpperCase()}
                        </i>
                      ))}
                  </span>
                </Link>
              );
            })}
          </div>
          {ps.length ? (
            <div className="ppl">
              {ps.map((m, i) => {
                const st = stats.get(m.id)!;
                return (
                  <div key={m.id} className={"pp" + (lead === m.id ? " lead" : "")}>
                    <Avatar name={m.name} i={i} />
                    <div>
                      <b>{m.name}</b>
                      {lead === m.id && (
                        <>
                          {" "}
                          <span className="lb">Pirmauja</span>
                        </>
                      )}
                      <small>
                        {st.p} tšk. · pergalės: {st.w} · skanėstai: {st.tr}
                      </small>
                      {x && scoredToday && <small>Šiandien: {state(m)}</small>}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p>Dalyvių dar nėra.</p>
          )}
        </div>
      </div>
      <aside className="box howto" aria-label="Kaip žaisti">
        <h3>Kaip žaisti</h3>
        <ol>
          <li>Atlik dienos užduotį {TOOLS[f.me.ai_tool].name} programėlėje.</li>
          <li>Pateik nuorodą į darbą arba trumpai aprašyk, ką sukūrei.</li>
          <li>Tėvai įvertina. Kas surenka daugiausia taškų, laimi dieną ir suka skanėstų ratą.</li>
          <li>Komandos dieną ({TEAM_DAY} d.) laimi visi, kas pateikė darbą, ir kiekvienas suka ratą po vieną kartą.</li>
          <li>
            Pirmąsias {FIRST_SCORED_DAY - 1} dienas tik išbandai užduotis. Pateikti ir taškai prasideda nuo{" "}
            {FIRST_SCORED_DAY} dienos.
          </li>
        </ol>
      </aside>
      <aside className="box letbox">
        <h3>Suplėšytas laiškas Kalėdų Seneliui</h3>
        <Letter
          pieces={await getRevealed(piecesBack(f.evals.length))}
          revealed={piecesBack(f.evals.length)}
          admin={f.admin}
        />
      </aside>
    </section>
  );
}

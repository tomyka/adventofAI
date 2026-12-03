import Link from "next/link";
import { getFamily, requireMember } from "@/lib/family";
import { CATS, D, ST, ename } from "@/lib/content";
import { dayOpen, handedIn, players, score, todayDay, winners, vilniusDate } from "@/lib/game";
import { WK, weekday } from "@/lib/dates";
import { Avatar } from "@/components/Avatar";
import { ElfMini } from "@/components/ElfMini";
import { Snow } from "@/components/Snow";
import { Letter } from "@/components/Letter";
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

  const x = t ? D[t - 1] : null,
    e = t ? ev(t) : undefined,
    win = t ? winners(e, t, ps, f.status) : [];
  const state = (id: string) =>
    win.includes(id) ? (
      <span className="w">laimėjo dieną</span>
    ) : handedIn(f.status, t, id) ? (
      <span className="s">pateikė{e ? "" : ", laukia vertinimo"}</span>
    ) : (
      "dar nepateikė"
    );
  const mine = t ? handedIn(f.status, t, f.me.id) : false;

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
              <div className="quote">
                <ElfMini i={ST[t - 1][0]} />
                <p>
                  <b>{ename(ST[t - 1][0])}:</b> „{ST[t - 1][1]}“
                </p>
              </div>
              <p>
                <b>Užduotis:</b> {x.k}
              </p>
              <p>
                <b>Pateik:</b> {x.r}
              </p>
              <div className="acts">
                {f.me.plays && (
                  <Link className="btn fill big" href={`/diena/${t}`}>
                    {mine ? "Peržiūrėti savo darbą" : "Pradėti kurti"}
                  </Link>
                )}
                {last > 0 && (
                  <span>
                    {last} dienos nugalėtojas: <b>{lastWin}</b>
                  </span>
                )}
              </div>
            </>
          )}
        </div>
        <div className="cal">
          <Snow />
          <div className="shead">
            <h3>24 dienos</h3>
            <span className="note">Žalia raidė: pateikė. Aukso raidė: laimėjo dieną.</span>
          </div>
          <div className="strip">
            {D.map((d0, i) => {
              const d = i + 1,
                w = weekday(s.season_year, d),
                we = w === 0 || w === 6 ? " we" : "";
              if (!dayOpen(d, s, now))
                return (
                  <span key={d} className={"sd lock" + we} title={`${WK[w]}, gruodžio ${d}: dar užrakinta`}>
                    <b>{d}</b>
                  </span>
                );
              const ww = winners(ev(d), d, ps, f.status);
              return (
                <Link
                  key={d}
                  className={"sd" + (d === t ? " t" : "") + (ww.length ? " won" : "") + we}
                  href={`/diena/${d}`}
                  title={`${d}. ${d0.t}`}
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
                        {st.p} tšk. · {st.w} perg. · {st.tr} skan.
                      </small>
                      {x && <small>Šiandien: {state(m.id)}</small>}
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
      <aside className="box letbox">
        <h3>Suplėšytas laiškas Kalėdų Seneliui</h3>
        <Letter pieces={await getRevealed(f.evals.length)} revealed={f.evals.length} admin={f.me.is_admin} />
      </aside>
    </section>
  );
}

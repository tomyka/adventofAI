import { D } from "./content";
import type { Evaluation, Member, Settings, Status, Treat } from "./types";

/* Calendar date in Lithuania, so a day opens at local midnight wherever the server runs. */
export function vilniusDate(now: Date): { y: number; m: number; d: number } {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Vilnius",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(now)
    .reduce<Record<string, string>>((a, x) => ({ ...a, [x.type]: x.value }), {});
  return { y: +p.year, m: +p.month, d: +p.day };
}

export function dayOpen(day: number, s: Settings, now: Date): boolean {
  if (s.unlock_all) return true;
  const t = vilniusDate(now);
  return t.y > s.season_year || (t.y === s.season_year && t.m === 12 && t.d >= day);
}

/* today's door (1..24), 0 before December, 24 after it */
export function todayDay(s: Settings, now: Date): number {
  const t = vilniusDate(now);
  if (t.y > s.season_year) return 24;
  if (t.y < s.season_year || t.m < 12) return s.unlock_all ? 24 : 0;
  return Math.min(24, t.d);
}

export const players = (members: Member[]) =>
  members.filter((m) => m.plays && !m.hidden).sort((a, b) => a.sort - b.sort);

export function handedIn(status: Status[], day: number, memberId: string) {
  return status.some((x) => x.day === day && x.member_id === memberId);
}

/* points only count for work that was handed in; day 24 counts double */
export function score(e: Evaluation | undefined, day: number, memberId: string, status: Status[]): number {
  if (!e || !handedIn(status, day, memberId)) return 0;
  const base = (e.scores[memberId] ?? []).reduce((a, b) => a + (+b || 0), 0) + (e.bonus[memberId] ? 2 : 0);
  return D[day - 1].dbl ? base * 2 : base;
}

export function winners(e: Evaluation | undefined, day: number, ps: Member[], status: Status[]): string[] {
  if (!e) return [];
  const pts = ps.map((m) => [m.id, score(e, day, m.id, status)] as const);
  const best = Math.max(0, ...pts.map(([, p]) => p));
  if (best === 0) return [];
  return D[day - 1].team
    ? pts.filter(([id]) => handedIn(status, day, id)).map(([id]) => id)
    : pts.filter(([, p]) => p === best).map(([id]) => id);
}

export function treatsLeft(treats: Treat[], evals: Evaluation[]): (Treat & { left: number })[] {
  const won = evals.flatMap((e) => Object.values(e.treats_won));
  return treats.map((t) => ({ ...t, left: Math.max(0, t.q - won.filter((w) => w === t.n).length) }));
}

export const seasonPoints = (memberId: string, evals: Evaluation[], status: Status[]) =>
  evals.reduce((a, e) => a + score(e, e.day, memberId, status), 0);

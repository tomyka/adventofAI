import { CR, D, LANGS, type Task } from "./content.ts";
import { forTool, type AiTool } from "./tool.ts";
import type { Evaluation, Member, Settings, Status, Treat } from "./types";

/* R-27: on the language day each player gets one language, picked at random but the same every time they look.
   A stable hash of the member and the year, so no state is stored and a newcomer does not shift anyone else. */
export const languageFor = (memberId: string, seasonYear: number): string => {
  let h = 0x811c9dc5;
  for (const c of `${seasonYear}:${memberId}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return LANGS[h % LANGS.length];
};

/* The day's task as this player sees it: the language day has the player's own language filled in (R-27), and a player
   who uses ChatGPT instead of Gemini gets the text for that tool (R-36). Gemini players get the text as it is. */
export const taskFor = (day: number, memberId: string, seasonYear: number, tool: AiTool = "gemini"): Task => {
  const x = D[day - 1];
  if (!x.lang && tool === "gemini") return x;
  const l = languageFor(memberId, seasonYear);
  const fill = (s: string) =>
    forTool(
      x.lang
        ? s
            .split("{kalba}")
            .join(`${l} kalba`)
            .split("{kalbos}")
            .join(`${l} kalbos`)
            .split("{kalbą}")
            .join(`${l} kalbą`)
        : s,
      tool,
    );
  return { ...x, t: forTool(x.t, tool), k: fill(x.k), r: fill(x.r), b: fill(x.b), p: fill(x.p) };
};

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

/* takes part in the game: does the tasks, is scored and can win */
export const isPlayer = (m: Member) => m.plays && !m.hidden;

export const players = (members: Member[]) => members.filter(isPlayer).sort((a, b) => a.sort - b.sort);

/* R-22: the day on which everyone who handed in wins */
export const TEAM_DAY = D.findIndex((x) => x.team) + 1;

export function handedIn(status: Status[], day: number, memberId: string) {
  return status.some((x) => x.day === day && x.member_id === memberId);
}

/* points for the bonus task, before the day's multiplier */
export const BONUS = 2;
const mult = (day: number) => (D[day - 1].dbl ? 2 : 1);

/* what the bonus task is worth on this day, as the scoring below counts it */
export const bonusPoints = (day: number) => BONUS * mult(day);

/* points only count for work that was handed in; day 24 counts double */
export function score(e: Evaluation | undefined, day: number, memberId: string, status: Status[]): number {
  if (!e || !handedIn(status, day, memberId)) return 0;
  const base = (e.scores[memberId] ?? []).reduce((a, b) => a + (+b || 0), 0) + (e.bonus[memberId] ? BONUS : 0);
  return base * mult(day);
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

/* rank on a scored day among those who handed in; equal points share a place */
export function place(
  e: Evaluation | undefined,
  day: number,
  memberId: string,
  ps: Member[],
  status: Status[],
): number | null {
  if (!e || !handedIn(status, day, memberId)) return null;
  const mine = score(e, day, memberId, status);
  return 1 + ps.filter((m) => handedIn(status, day, m.id) && score(e, day, m.id, status) > mine).length;
}

/* R-18: added after the day was scored, so she never could hand it in */
export const joinedLater = (m: Member, e: Evaluation | undefined, handed: boolean) =>
  !!e && !handed && Date.parse(m.created_at) > Date.parse(e.evaluated_at);

export const notHandedIn = (day: number, ps: Member[], status: Status[]) =>
  ps.filter((m) => !handedIn(status, day, m.id));

/* one 1-5 score for every criterion */
export const scoresComplete = (v: (number | null)[] | undefined) =>
  !!v && v.length === CR.length && v.every((x) => Number.isInteger(x) && x! >= 1 && x! <= 5);

/* players who handed in but are missing a 1-5 score for some criterion: a day is published only complete */
export const missingScores = (
  day: number,
  ps: Member[],
  status: Status[],
  scores: Record<string, (number | null)[]>,
): string[] => ps.filter((m) => handedIn(status, day, m.id) && !scoresComplete(scores[m.id])).map((m) => m.id);

/* the one wording for an incomplete scoring, shown by the form and by the server action */
export const missingScoresMessage = (names: string[]) =>
  `Trūksta balų: ${names.join(", ")}. Įvertinkite visus kriterijus.`;

/* R-34: days 1 to 5 carry the task only; hand-in and scoring start with this day. The database has the same
   number in first_scored_day(). */
export const FIRST_SCORED_DAY = 6;
export const isScoredDay = (day: number) => day >= FIRST_SCORED_DAY;

/* R-21, R-34: the first scored day also brings back the pieces of the unscored days, so the letter is whole on day 24 */
export const piecesBack = (scoredDays: number) =>
  scoredDays > 0 ? Math.min(D.length, scoredDays + FIRST_SCORED_DAY - 1) : 0;

/* what a player does to finish a day: hand in work on scored days, mark it done on the others (R-34) */
export const finishWord = (day: number) => (isScoredDay(day) ? "pateik" : "atlik");

/* R-4: a day takes hand-ins and edits from the day it opens until it is scored. Days 1 to 5 are never scored,
   so they stay open for the one-click "done" marker (R-34). */
export const handInOpen = (day: number, s: Settings, now: Date, evals: Evaluation[]) =>
  dayOpen(day, s, now) && !evals.some((e) => e.day === day);

/* R-33: a day takes a new hand-in when its date has come AND the day before is done: handed in, or closed by scoring
   (then it counts as missed, so nobody is stuck). Day 1 needs only its date. On days 1 to 5, which are not scored,
   "handed in" is the one-click done marker (R-34). unlock_all, the admin's test switch, skips the order as it skips
   the date. The database enforces the same rule in day_unlocked(). */
export const dayUnlocked = (
  day: number,
  s: Settings,
  now: Date,
  evals: Evaluation[],
  status: Status[],
  memberId: string,
) =>
  s.unlock_all ||
  (dayOpen(day, s, now) && (day === 1 || handedIn(status, day - 1, memberId) || evals.some((e) => e.day === day - 1)));

/* the days this person can hand in right now: with the order rule that is the first one they have not done */
export const catchUpDays = (s: Settings, now: Date, evals: Evaluation[], status: Status[], memberId: string) =>
  D.map((_, i) => i + 1).filter(
    (d) =>
      handInOpen(d, s, now, evals) && !handedIn(status, d, memberId) && dayUnlocked(d, s, now, evals, status, memberId),
  );

/* R-5, R-14: one treat per winner, and no spin at all once a re-score closed the day's wheel */
export const spinOpen = (e: Evaluation | undefined, memberId: string) =>
  !!e && !e.treats_won[memberId] && !e.treats_closed;

/* every treat the day gave out, also to someone a re-score took the win from (R-14) */
export const treatsGiven = (e: Evaluation | undefined, members: Member[]) =>
  [...members]
    .sort((a, b) => a.sort - b.sort)
    .filter((m) => e?.treats_won[m.id])
    .map((m) => ({ id: m.id, name: m.name, treat: e!.treats_won[m.id] }));

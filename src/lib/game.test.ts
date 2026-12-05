import { test } from "node:test";
import assert from "node:assert/strict";
import {
  catchUpDays,
  dayUnlocked,
  FIRST_SCORED_DAY,
  handInOpen,
  isScoredDay,
  joinedLater,
  missingScores,
  notHandedIn,
  piecesBack,
  place,
  scoresComplete,
  spinOpen,
  treatsGiven,
} from "./game.ts";
import type { Evaluation, Member, Settings, Status } from "./types";

const m = (id: string, sort: number, created_at = "2026-11-01T00:00:00Z"): Member => ({
  id,
  name: id.toUpperCase(),
  plays: true,
  hidden: false,
  sort,
  created_at,
  ai_tool: "gemini",
});
const A = m("a", 0),
  B = m("b", 1),
  C = m("c", 2);
const ps = [A, B, C];
const st = (day: number, member_id: string): Status => ({
  day,
  member_id,
  submitted_at: `2026-12-0${day}T16:00:00Z`,
  edited_at: null,
  bonus: false,
});
const ev = (day: number, scores: Record<string, number[]>, extra: Partial<Evaluation> = {}): Evaluation => ({
  day,
  scores,
  bonus: {},
  treats_won: {},
  treats_closed: false,
  evaluated_at: `2026-12-0${day}T20:00:00Z`,
  ...extra,
});
const S: Settings = { season_year: 2026, unlock_all: false, skill_url: null, treats: [] };

test("joinedLater: added after the day was scored and did not hand in", () => {
  const e = ev(1, { a: [3, 3, 3, 3] });
  const late = m("late", 3, "2026-12-02T09:00:00Z");
  assert.equal(joinedLater(late, e, false), true);
  assert.equal(joinedLater(A, e, false), false, "was there before the scoring: just did not hand in");
  assert.equal(joinedLater(late, undefined, false), false, "an unscored day is still open to her");
  assert.equal(joinedLater(late, e, true), false, "whoever handed in took part");
});

test("place: 1-based rank by points among those who handed in, ties share a place", () => {
  const status = [st(1, "a"), st(1, "b"), st(1, "c")];
  const e = ev(1, { a: [5, 5, 5, 5], b: [3, 3, 3, 3], c: [5, 5, 5, 5] });
  assert.equal(place(e, 1, "a", ps, status), 1);
  assert.equal(place(e, 1, "c", ps, status), 1);
  assert.equal(place(e, 1, "b", ps, status), 3);
  assert.equal(place(e, 1, "b", ps, [st(1, "b")]), 1, "only those who handed in compete");
  assert.equal(place(e, 1, "a", ps, [st(1, "b")]), null, "no place without a hand-in");
  assert.equal(place(undefined, 1, "a", ps, status), null, "no place before scoring");
});

test("missingScores: everyone who handed in needs a 1-5 score for every criterion", () => {
  const status = [st(1, "a"), st(1, "b")];
  assert.deepEqual(missingScores(1, ps, status, { a: [3, 3, 3, 3], b: [3, 3, 3, 3] }), []);
  assert.deepEqual(missingScores(1, ps, status, { a: [3, 3, 3, 3] }), ["b"]);
  assert.deepEqual(missingScores(1, ps, status, { a: [3, null, 3, 3], b: [3, 3, 3, 3] }), ["a"]);
  assert.deepEqual(missingScores(1, ps, status, { a: [3, 3, 3], b: [3, 3, 3, 0] }), ["a", "b"]);
});

test("scoresComplete: four whole scores from 1 to 5", () => {
  assert.equal(scoresComplete([1, 2, 3, 5]), true);
  assert.equal(scoresComplete([1, 2, 3, null]), false);
  assert.equal(scoresComplete([1, 2, 3, 6]), false);
  assert.equal(scoresComplete([1, 2, 3.5, 4]), false);
  assert.equal(scoresComplete(undefined), false);
});

test("notHandedIn: players without a hand-in that day, in order", () => {
  assert.deepEqual(
    notHandedIn(1, ps, [st(1, "b"), st(2, "a")]).map((x) => x.id),
    ["a", "c"],
  );
});

/* 8 December 2026: days 1 to 8 have their date; scoring starts on day 6 (R-34) */
const NOW8 = new Date("2026-12-08T10:00:00Z");

test("handInOpen: an open day takes hand-ins until it is scored; days 1 to 5 stay open for the done marker (R-34)", () => {
  assert.equal(handInOpen(7, S, NOW8, []), true);
  assert.equal(handInOpen(7, S, NOW8, [ev(7, {})]), false, "scored");
  assert.equal(handInOpen(9, S, NOW8, []), false, "not open yet");
  assert.equal(handInOpen(2, S, NOW8, []), true, "an unscored day is never closed by scoring");
});

test("catchUpDays: the first open, unscored day this person has not done, days 1 to 5 included (R-33, R-34)", () => {
  const evals = [ev(6, { a: [3, 3, 3, 3] })];
  const first5 = (id: string) => range(1, 5).map((d) => st(d, id));
  assert.deepEqual(catchUpDays(S, NOW8, evals, [...first5("a"), st(7, "a")], "a"), [8]);
  assert.deepEqual(catchUpDays(S, NOW8, evals, first5("b"), "b"), [7], "day 8 waits for day 7");
  assert.deepEqual(
    catchUpDays({ ...S, unlock_all: true }, NOW8, evals, [], "b"),
    [1, 2, 3, 4, 5, 7, 8, ...range(9, 24)],
    "test switch",
  );
  assert.deepEqual(catchUpDays(S, NOW8, [], [], "b"), [1], "days go one by one from day 1, the unscored ones too");
  assert.deepEqual(catchUpDays(S, NOW8, [], first5("b"), "b"), [6], "day 6 follows day 5 like every day");
});

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

test("dayUnlocked: the date and the day before both count, on unscored days too (R-33, R-34)", () => {
  const none: Evaluation[] = [];
  assert.equal(dayUnlocked(1, S, NOW8, none, [], "b"), true, "day 1 needs only its date");
  assert.equal(dayUnlocked(2, S, NOW8, none, [], "b"), false, "day 1 is not done, though day 2 is not scored");
  assert.equal(dayUnlocked(2, S, NOW8, none, [st(1, "b")], "b"), true, "day 1 marked done");
  assert.equal(dayUnlocked(6, S, NOW8, none, [], "b"), false, "day 6 follows day 5 like every day");
  assert.equal(dayUnlocked(7, S, NOW8, none, [], "b"), false, "day 6 is not done");
  assert.equal(dayUnlocked(7, S, NOW8, none, [st(6, "b")], "b"), true, "day 6 handed in");
  assert.equal(dayUnlocked(7, S, NOW8, none, [st(6, "a")], "b"), false, "someone else's hand-in does not count");
  assert.equal(dayUnlocked(8, S, NOW8, none, [st(6, "b")], "b"), false, "no skipping day 7");
  assert.equal(dayUnlocked(7, S, NOW8, [ev(6, {})], [], "b"), true, "a day closed by scoring counts as done");
  assert.equal(dayUnlocked(9, S, NOW8, none, [st(8, "b")], "b"), false, "the date has not come, whatever is done");
  assert.equal(dayUnlocked(20, { ...S, unlock_all: true }, NOW8, none, [], "b"), true, "the test switch skips both");
});

test("scoring starts on day 6 and the first scored day brings back the pieces of days 1 to 5 (R-34)", () => {
  assert.equal(FIRST_SCORED_DAY, 6);
  assert.deepEqual(range(1, 8).map(isScoredDay), [false, false, false, false, false, true, true, true]);
  assert.equal(piecesBack(0), 0, "no piece before the first scored day");
  assert.equal(piecesBack(1), 6, "the first scored day also returns the five of days 1 to 5");
  assert.equal(piecesBack(2), 7);
  assert.equal(piecesBack(19), 24, "days 6 to 24 give back the whole letter");
});

test("spinOpen: a winner may spin once, and never on a day whose wheel closed after a re-score", () => {
  assert.equal(spinOpen(ev(1, {}), "a"), true);
  assert.equal(spinOpen(ev(1, {}, { treats_won: { a: "Šokoladas" } }), "a"), false, "already has a treat");
  assert.equal(spinOpen(ev(1, {}, { treats_closed: true, treats_won: { b: "Šokoladas" } }), "a"), false);
  assert.equal(spinOpen(undefined, "a"), false);
});

test("treatsGiven: every treat given that day, also to someone who is no longer the winner", () => {
  const e = ev(1, {}, { treats_won: { b: "Mandarinai", a: "Šokoladas" } });
  assert.deepEqual(treatsGiven(e, ps), [
    { id: "a", name: "A", treat: "Šokoladas" },
    { id: "b", name: "B", treat: "Mandarinai" },
  ]);
  assert.deepEqual(treatsGiven(undefined, ps), []);
});

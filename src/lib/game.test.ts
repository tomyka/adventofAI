import { test } from "node:test";
import assert from "node:assert/strict";
import {
  catchUpDays,
  dayUnlocked,
  handInOpen,
  joinedLater,
  missingScores,
  notHandedIn,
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
/* 3 December 2026, noon in Vilnius */
const NOW = new Date("2026-12-03T10:00:00Z");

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

test("handInOpen: an open day takes hand-ins until it is scored", () => {
  assert.equal(handInOpen(2, S, NOW, []), true);
  assert.equal(handInOpen(2, S, NOW, [ev(2, {})]), false, "scored");
  assert.equal(handInOpen(4, S, NOW, []), false, "not open yet");
});

test("catchUpDays: the first open, unscored day this person has not handed in (R-33)", () => {
  const evals = [ev(1, { a: [3, 3, 3, 3] })];
  assert.deepEqual(catchUpDays(S, NOW, evals, [st(2, "a")], "a"), [3]);
  assert.deepEqual(catchUpDays(S, NOW, evals, [], "b"), [2], "day 3 waits for day 2");
  assert.deepEqual(
    catchUpDays({ ...S, unlock_all: true }, NOW, evals, [], "b"),
    [2, 3, ...range(4, 24)],
    "test switch",
  );
});

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

test("dayUnlocked: the date and the day before both count (R-33)", () => {
  const none: Evaluation[] = [];
  assert.equal(dayUnlocked(1, S, NOW, none, [], "b"), true, "day 1 needs only its date");
  assert.equal(dayUnlocked(2, S, NOW, none, [], "b"), false, "day 1 is not done");
  assert.equal(dayUnlocked(2, S, NOW, none, [st(1, "b")], "b"), true, "day 1 handed in");
  assert.equal(dayUnlocked(2, S, NOW, none, [st(1, "a")], "b"), false, "someone else's hand-in does not count");
  assert.equal(dayUnlocked(3, S, NOW, none, [st(1, "b")], "b"), false, "no skipping day 2");
  assert.equal(dayUnlocked(2, S, NOW, [ev(1, {})], [], "b"), true, "a day closed by scoring counts as done");
  assert.equal(dayUnlocked(4, S, NOW, none, [st(3, "b")], "b"), false, "the date has not come, whatever is done");
  assert.equal(dayUnlocked(9, { ...S, unlock_all: true }, NOW, none, [], "b"), true, "the test switch skips both");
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

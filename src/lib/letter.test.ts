import { test } from "node:test";
import assert from "node:assert/strict";
import { LETTER_MAX, PIECE_MAX, PIECES, ranksFor, readingLine, shuffleRanks, splitLetter } from "./letter.ts";

const TEXT =
  "Mielas Kalėdų Seneli,\nšiais metais mes visi kartu mokėmės kurti su dirbtiniu intelektu. " +
  "Norime paprašyti vieno dalyko: kad per Kūčias visa šeima susėstų prie stalo ir juoktųsi. Ačiū!";

test("splits into 24 pieces that join back to the text", () => {
  const r = splitLetter(TEXT);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.pieces.length, PIECES);
  for (const p of r.pieces) assert.ok(p.trim(), "no empty piece");
  assert.equal(r.pieces.join(""), TEXT);
});

test("keeps the words in reading order and spreads them evenly", () => {
  const words = Array.from({ length: 50 }, (_, i) => `w${i}`).join(" ");
  const r = splitLetter(words);
  assert.ok(r.ok);
  if (!r.ok) return;
  const sizes = r.pieces.map((p) => p.trim().split(/\s+/).length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
  assert.equal(r.pieces.join("").trim(), words);
});

test("refuses a letter that is too short or too long", () => {
  assert.equal(splitLetter("per trumpas laiškas").ok, false);
  assert.equal(splitLetter(("žodis ".repeat(100) + "x").slice(0, LETTER_MAX + 1)).ok, false);
});

test("refuses a piece longer than the database allows", () => {
  assert.equal(splitLetter("a ".repeat(23) + "b".repeat(PIECE_MAX + 1)).ok, false);
});

test("shuffle gives every rank from 1 to 24 once", () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const r = shuffleRanks(rnd);
  assert.deepEqual(
    [...r].sort((a, b) => a - b),
    Array.from({ length: PIECES }, (_, i) => i + 1),
  );
});

test("editing the letter keeps the order pieces come back in", () => {
  const old = shuffleRanks(Math.random);
  assert.deepEqual(
    ranksFor(old, () => 0),
    old,
  );
  const fresh = ranksFor(null, () => 0);
  assert.deepEqual(
    [...fresh].sort((a, b) => a - b),
    Array.from({ length: PIECES }, (_, i) => i + 1),
  );
  assert.notDeepEqual(
    ranksFor(old.slice(0, 23), () => 0),
    old.slice(0, 23),
    "an incomplete order is replaced",
  );
});

test("reading line shows blanks for missing pieces", () => {
  assert.equal(
    readingLine([
      { piece: 1, text: "Mielas " },
      { piece: 3, text: "Seneli,\n" },
    ]),
    "Mielas ____ Seneli, ____",
  );
});

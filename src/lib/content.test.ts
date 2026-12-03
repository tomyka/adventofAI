import { test } from "node:test";
import assert from "node:assert/strict";
import { CATS, CR, D, ST } from "./content.ts";

const TITLES = [
  "Labas, Gemini",
  "Tikslus prašymas",
  "Laiškas Kalėdų Seneliui",
  "Faktų detektyvas",
  "Neegzistuojantis žvėris",
  "Taip ar ne",
  "Šventinė vakarienė",
  "Gyvas atvirukas",
  "Ką mato Gemini?",
  "Šeimos kahoot",
  "Sukčių žinutė",
  "Pagauk snaigę",
  "Gemini mokytojas",
  "Stalo žaidimas",
  "Komiksas",
  "Kalėdinis pianinas",
  "Paaiškink paprastai",
  "Pakeisk savo žaidimą",
  "Kūčių burtai",
  "Komandos diena",
  "Dovanų tyrėjas",
  "Didžiojo projekto planas",
  "Gamyba ir šlifavimas",
  "Kūčių premjera",
];

test("24 days in the agreed order", () => {
  assert.deepEqual(
    D.map((x) => x.t),
    TITLES,
  );
  assert.equal(ST.length, 24);
});

test("every day is complete and uses a known category", () => {
  for (const x of D) {
    for (const f of ["t", "k", "r", "b", "p"] as const) assert.ok(x[f].trim(), `${x.t}: ${f} empty`);
    assert.ok(x.c in CATS, `${x.t}: unknown category ${x.c}`);
    assert.ok(x.m > 0);
  }
  assert.equal(CATS.kas[0], "Kasdienybė");
});

test("scoring flags stay on the team day and the finale only", () => {
  assert.deepEqual(
    D.flatMap((x, i) => (x.team ? [i + 1] : [])),
    [20],
  );
  assert.deepEqual(
    D.flatMap((x, i) => (x.dbl ? [i + 1] : [])),
    [24],
  );
});

test("tasks speak about Gemini, not to an elf", () => {
  for (const x of D) for (const s of [x.k, x.r, x.b]) assert.doesNotMatch(s, /\belf(as|ui|u|o|ą)\b/i, x.t);
  assert.equal(CR[2], "Kaip kalbėjosi su Gemini");
});

test("Gemini menu names match the app's labels (#15)", () => {
  assert.match(D[8].k, /„Failų įkėlimas“/);
  assert.match(D[12].k, /„Pagalba mokantis“/);
  assert.match(D[20].k, /„Daugiau įrankių“/);
  assert.match(D[20].k, /„Deep Research“/);
  assert.doesNotMatch(D[20].k, /„Deep Research“ ir/);
});

test("story lines follow the torn letter, not the old straw loom", () => {
  for (const [, s] of ST) assert.doesNotMatch(s, /šiaudel|stakl/i, s);
});

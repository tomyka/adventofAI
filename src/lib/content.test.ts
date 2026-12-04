import { test } from "node:test";
import assert from "node:assert/strict";
import { CATS, CR, D, LANGS, ST } from "./content.ts";
import { languageFor, taskFor } from "./game.ts";
import { weekday } from "./dates.ts";

const TITLES = [
  "Labas, Gemini",
  "Tikslus prašymas",
  "Šeimos Kalėdų istorija",
  "Faktų detektyvas",
  "Neegzistuojantis žvėris",
  "Taip ar ne",
  "Šventinė vakarienė",
  "Gyvas atvirukas",
  "Ką mato Gemini?",
  "Šeimos kahoot",
  "Sukčių žinutė",
  "Pagauk snaigę",
  "Stalo žaidimas",
  "Nežinoma kalba",
  "Komiksas",
  "Paaiškink paprastai",
  "Pakeisk savo žaidimą",
  "Naujas Kūčių patiekalas",
  "Išmok nuo nulio",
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
  assert.match(D[18].k, /„Pagalba mokantis“/);
  assert.match(D[20].k, /„Daugiau įrankių“/);
  assert.match(D[20].k, /„Deep Research“/);
  assert.doesNotMatch(D[20].k, /„Deep Research“ ir/);
});

test("weekends of 2026 carry the long, demanding tasks (R-26)", () => {
  const all = D.map((_, i) => i + 1);
  const weekend = all.filter((d) => [0, 6].includes(weekday(2026, d)));
  assert.deepEqual(weekend, [5, 6, 12, 13, 19, 20]);
  for (const d of weekend) assert.ok(D[d - 1].m >= 40, `day ${d} is a weekend day and needs 40 min or more`);
  const avg = (ds: number[]) => ds.reduce((s, d) => s + D[d - 1].m, 0) / ds.length;
  assert.ok(
    avg(weekend) > avg(all.filter((d) => !weekend.includes(d))) + 10,
    "weekend tasks should take clearly longer than weekday tasks",
  );
});

test("only the language day carries a language, and every placeholder is one the app fills (R-27)", () => {
  assert.deepEqual(
    D.flatMap((x, i) => (x.lang ? [i + 1] : [])),
    [14],
  );
  for (const [i, x] of D.entries())
    for (const s of [x.k, x.r, x.b, x.p])
      assert.equal(/\{[^}]*\}/.test(s.replace(/\{(kalba|kalbos|kalbą)\}/g, "")), false, `day ${i + 1}: stray {}`);
  assert.ok(LANGS.length >= 12 && new Set(LANGS).size === LANGS.length);
});

test("a player gets one language, always the same, and a family gets a spread (R-27)", () => {
  const id = "11111111-2222-3333-4444-555555555555";
  assert.equal(languageFor(id, 2026), languageFor(id, 2026));
  assert.ok((LANGS as readonly string[]).includes(languageFor(id, 2026)));
  const seen = new Set(
    Array.from({ length: 200 }, (_, i) => languageFor(`00000000-0000-0000-0000-${String(i).padStart(12, "0")}`, 2026)),
  );
  assert.ok(seen.size >= 12, `only ${seen.size} different languages over 200 players`);
  assert.match(taskFor(14, id, 2026).k, new RegExp(`${languageFor(id, 2026)} kalba`));
  assert.equal(taskFor(1, id, 2026), D[0], "a day without a language is returned as is");
});

test("story lines follow the torn letter, not the old straw loom", () => {
  for (const [, s] of ST) assert.doesNotMatch(s, /šiaudel|stakl/i, s);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { CATS, CR, D, LANGS, ST } from "./content.ts";
import { languageFor, taskFor } from "./game.ts";
import { weekday } from "./dates.ts";

const TITLES = [
  /* week 1 (1-6): talking to Gemini and staying safe; poem on Saturday 5, song on Sunday 6 */
  "Labas, Gemini",
  "Pataisyk atsakymą",
  "Faktų detektyvas",
  "Sukčių žinutė",
  "Tikslus prašymas",
  "Kalėdinė daina",
  /* week 2 (7-13): everything visual; a game on Saturday 12, a video on Sunday 13 */
  "Neegzistuojantis žvėris",
  "Gyvas atvirukas",
  "Ką mato Gemini?",
  "Komiksas",
  "Mano piešinys",
  "Šeimos kahoot",
  "Kalėdinis filmukas",
  /* week 3 (14-20): recipes, Kūčios and learning; the team day on Sunday 20 */
  "Šventinė vakarienė",
  "Šeimos Kalėdų istorija",
  "Nežinoma kalba",
  "Paaiškink paprastai",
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

test("the weeks follow the owner's themes (R-28)", () => {
  const cats = (from: number, to: number) => D.slice(from - 1, to).map((x) => x.c);
  assert.ok(cats(1, 6).filter((c) => c === "sau").length >= 2, "week 1 teaches safety");
  assert.equal(D[4].t, "Tikslus prašymas", "the poem is on Saturday 5");
  assert.equal(D[5].t, "Kalėdinė daina", "the song is on Sunday 6");
  assert.equal(D[11].c, "zai", "a game on Saturday 12");
  assert.equal(D[12].t, "Kalėdinis filmukas", "a video on Sunday 13");
  for (const d of [7, 8, 9, 10, 11, 12, 13])
    assert.ok(["kur", "kod", "zai", "kas"].includes(D[d - 1].c), `week 2 day ${d} is visual work`);
  assert.deepEqual(
    [14, 15, 16, 17, 18, 19, 20].map((d) => D[d - 1].t),
    [
      "Šventinė vakarienė",
      "Šeimos Kalėdų istorija",
      "Nežinoma kalba",
      "Paaiškink paprastai",
      "Naujas Kūčių patiekalas",
      "Išmok nuo nulio",
      "Komandos diena",
    ],
  );
});

test("the video day works without a video: a child account may not have one", () => {
  const x = D[12];
  assert.match(x.k, /paprašyk suaugusiojo/);
  assert.match(x.r, /3 paveikslėliai/);
});

test("only the language day carries a language, and every placeholder is one the app fills (R-27)", () => {
  assert.deepEqual(
    D.flatMap((x, i) => (x.lang ? [i + 1] : [])),
    [16],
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
  assert.match(taskFor(16, id, 2026).k, new RegExp(`${languageFor(id, 2026)} kalba`));
  assert.equal(taskFor(1, id, 2026), D[0], "a day without a language is returned as is");
});

test("story lines follow the torn letter, not the old straw loom", () => {
  for (const [, s] of ST) assert.doesNotMatch(s, /šiaudel|stakl/i, s);
});

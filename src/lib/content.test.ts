import { test } from "node:test";
import assert from "node:assert/strict";
import { CATS, CR, D, LANGS, ST } from "./content.ts";
import { languageFor, taskFor } from "./game.ts";
import { weekday } from "./dates.ts";

const TITLES = [
  /* week 1 (1-6): techniques for working with AI; poem on Saturday 5, song on Sunday 6 */
  "Labas, Gemini",
  "Kas aš, kas Gemini",
  "Paaiškink paprastai",
  "Sukčių žinutė",
  "Tikslus prašymas",
  "Kalėdinė daina",
  /* week 2 (7-13): creativity: text, images, music, a game on Saturday 12, a video on Sunday 13 */
  "Šeimos Kalėdų istorija",
  "Neegzistuojantis žvėris",
  "Kalėdinis pianinas",
  "Komiksas",
  "Mano piešinys",
  "Šeimos kahoot",
  "Kalėdinis filmukas",
  /* week 3 (14-20): skills put together into bigger things; a logic game on Saturday 19, the team day on Sunday 20 */
  "Šventinė vakarienė",
  "Nežinoma kalba",
  "Kalbų kortelės",
  "Išmok nuo nulio",
  "Naujas Kūčių patiekalas",
  "Kryžiukai ir nuliukai",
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
  assert.match(D[10].k, /„Failų įkėlimas“/);
  assert.match(D[16].k, /„Pagalba mokantis“/);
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

test("the weeks follow the owner's themes (R-30)", () => {
  assert.equal(D[4].t, "Tikslus prašymas", "the poem is on Saturday 5");
  assert.equal(D[5].t, "Kalėdinė daina", "the song is on Sunday 6");
  assert.equal(D[3].c, "sau", "week 1 teaches safety");
  assert.equal(D[11].c, "zai", "a game on Saturday 12");
  assert.equal(D[12].t, "Kalėdinis filmukas", "a video on Sunday 13");
  assert.equal(D[18].c, "zai", "a logic game on Saturday 19");
  /* week 2 touches text, images, music, a game and a video */
  assert.deepEqual(
    [7, 8, 9, 10, 11, 12, 13].map((d) => D[d - 1].t),
    [
      "Šeimos Kalėdų istorija",
      "Neegzistuojantis žvėris",
      "Kalėdinis pianinas",
      "Komiksas",
      "Mano piešinys",
      "Šeimos kahoot",
      "Kalėdinis filmukas",
    ],
  );
});

test("players are beginners: day 1 shows what Gemini can and cannot do, and tools are explained where they first appear (R-31)", () => {
  assert.match(D[0].k, /ko nemoki/);
  assert.match(D[0].k, /kartais klysta/);
  const canvas = D.findIndex((x) => /Canvas/.test(x.k));
  assert.equal(D[canvas].t, "Kalėdinis pianinas", "the first Canvas day");
  assert.match(D[canvas].k, /Canvas: tai langas/, "Canvas is explained on its first day");
});

test("the four request steps are taught on day 2 (with follow-ups) and reused for own text, safety, writing, recipes, research and plans (R-31)", () => {
  assert.match(D[1].k, /keturis žingsnius/);
  assert.match(D[1].k, /Pataisyk atsakymą dviem pastabomis/, "day 2 also teaches follow-up remarks");
  for (const d of [3, 4, 5, 14, 18, 22]) assert.match(D[d - 1].k, /keturis žingsnius/, `day ${d}`);
  for (const d of [2, 3, 4, 5, 6, 14, 16, 18, 19, 21, 22]) {
    assert.match(D[d - 1].p, /Esu /, `day ${d} says who I am`);
    assert.match(D[d - 1].p, /Būk /, `day ${d} says who Gemini is`);
  }
});

test("the video day works without a video: a child account may not have one", () => {
  const x = D[12];
  assert.match(x.k, /paprašyk suaugusiojo/);
  assert.match(x.r, /3 paveikslėliai/);
});

test("only the language day carries a language, and every placeholder is one the app fills (R-27)", () => {
  assert.deepEqual(
    D.flatMap((x, i) => (x.lang ? [i + 1] : [])),
    [15],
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
  assert.match(taskFor(15, id, 2026).k, new RegExp(`${languageFor(id, 2026)} kalba`));
  assert.equal(taskFor(1, id, 2026), D[0], "a day without a language is returned as is");
});

test("story lines follow the torn letter, not the old straw loom", () => {
  for (const [, s] of ST) assert.doesNotMatch(s, /šiaudel|stakl/i, s);
});

// Seeds the local persona stack (docs/personas/README.md, "Seed data") and writes session cookies per persona.
// Idempotent on a reset database; refuses a non-local Supabase (lib.mjs).
import { writeFileSync } from "fs";
import { admin, createUsers, must, sessionCookies } from "./lib.mjs";
import { TREATS0 } from "../src/lib/content.ts";

const P = {
  rasa: { email: "persona-rasa@advent.test", name: "Rasa", plays: true, is_admin: true },
  ugne: { email: "persona-ugne@advent.test", name: "Ugnė", plays: true, is_admin: false },
  matas: { email: "persona-matas@advent.test", name: "Matas", plays: true, is_admin: false },
  elze: { email: "persona-elze@advent.test", name: "Elzė", plays: true, is_admin: false },
  algirdas: { email: "persona-algirdas@advent.test", name: "Senelis Algirdas", plays: true, is_admin: false },
};
const STRANGER = "persona-svetimas@advent.test";
const all = [...Object.values(P).map((p) => p.email), STRANGER];

/* the real calendar decides which days are open; the season is the current year */
const year = Number(new Intl.DateTimeFormat("en", { timeZone: "Europe/Vilnius", year: "numeric" }).format(new Date()));
const at = (d, h) => new Date(Date.UTC(year, 11, d, h)).toISOString();

/* everyone was added before the season; Algirdas on Dec 2, after day 1 was scored (Dec 1 20:00), so R-18 shows
   him as "prisijungė vėliau" on day 1 */
const added = (k) => (k === "algirdas" ? at(2, 9) : new Date(Date.UTC(year, 10, 25)).toISOString());

await createUsers(all);
const members = must(
  await admin
    .from("members")
    .upsert(
      Object.entries(P).map(([k, p], i) => ({ ...p, sort: i, created_at: added(k) })),
      { onConflict: "email" },
    )
    .select("id,email"),
);
const id = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, members.find((m) => m.email === p.email).id]));
must(
  await admin
    .from("settings")
    .update({ season_year: year, unlock_all: false, skill_url: null, treats: TREATS0 })
    .eq("id", 1),
);

/* day 1 scored (Ugnė won and spun), day 2 handed in and waiting; Algirdas joined late and has nothing yet */
const subs = [
  {
    day: 1,
    member_id: id.ugne,
    link: "https://gemini.google.com/share/persona-ugne-1",
    what: "5 klausimai apie Kalėdas kitose šalyse; labiausiai nustebino Japonijos KFC tradicija.",
    prompt: "Kaip Kalėdas švenčia Japonijoje?",
    bonus: true,
    submitted_at: at(1, 16),
  },
  {
    day: 1,
    member_id: id.matas,
    link: null,
    what: "klausiau apie elnius",
    prompt: "kodel elniai skraido",
    bonus: false,
    submitted_at: at(1, 17),
  },
  {
    day: 1,
    member_id: id.elze,
    link: null,
    what: "Mama užrašė: Elzė paklausė, ar Australijoje Kalėdų Senelis maudosi jūroje.",
    prompt: "ar Australijoje šilta per Kalėdas",
    bonus: false,
    submitted_at: at(1, 18),
  },
  {
    day: 2,
    member_id: id.ugne,
    link: "https://gemini.google.com/share/persona-ugne-2",
    what: "Du eilėraščiai apie sniegą, antras daug geresnis.",
    prompt: "Parašyk 8 eilučių eilėraštį apie sniegą 11-mečiui, juokingą, su rimu.",
    bonus: false,
    submitted_at: at(2, 16),
  },
  {
    day: 2,
    member_id: id.matas,
    link: "https://gemini.google.com/share/persona-matas-2",
    what: "eilerasciai",
    prompt: "eilerastis apie sniega",
    bonus: false,
    submitted_at: at(2, 19),
  },
];
must(await admin.from("submissions").upsert(subs));
must(
  await admin.from("evaluations").upsert({
    day: 1,
    scores: { [id.ugne]: [4, 5, 4, 4], [id.matas]: [3, 2, 3, 3], [id.elze]: [4, 3, 3, 5] },
    bonus: { [id.ugne]: true },
    treats_won: { [id.ugne]: TREATS0[0].n },
    evaluated_at: at(1, 20),
  }),
);

const out = await sessionCookies(all);
writeFileSync(process.env.OUT, JSON.stringify(out));
console.log("persona stack seeded:", Object.keys(out).join(", "));

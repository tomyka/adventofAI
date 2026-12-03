// Seeds the local Supabase with the e2e family and writes a session cookie set per user.
import { writeFileSync } from "fs";
import { admin, createUsers, must, sessionCookies } from "./lib.mjs";

const users = [
  ["tata@x.lt", "Tėtis", false, true],
  ["p@x.lt", "Kajus", true, false],
  ["g@x.lt", "Austėja", true, false],
  ["svetimas@x.lt", null],
];
await createUsers(users.map((u) => u[0]));
must(
  await admin.from("members").upsert(
    users.filter((u) => u[1]).map(([email, name, plays, is_admin], i) => ({ email, name, plays, is_admin, sort: i })),
    { onConflict: "email" },
  ),
);
must(
  await admin
    .from("settings")
    .update({
      unlock_all: true,
      treats: [
        { n: "Šokoladas", q: 2 },
        { n: "Mandarinai", q: 3 },
      ],
    })
    .eq("id", 1),
);
const out = await sessionCookies(users.map((u) => u[0]));
writeFileSync(process.env.OUT, JSON.stringify(out));
console.log("seeded", Object.keys(out));

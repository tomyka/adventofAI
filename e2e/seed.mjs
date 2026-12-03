// Seeds the local Supabase with a family and writes a session cookie set per user.
import { createRequire } from "module";
import { writeFileSync } from "fs";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const { createServerClient } = require("@supabase/ssr");
const URL = process.env.API_URL, SR = process.env.SERVICE_ROLE_KEY, PK = process.env.PK;
const admin = createClient(URL, SR, { auth: { persistSession: false } });
const users = [["tata@x.lt", "Tėtis", false, true], ["p@x.lt", "Paulius", true, false], ["g@x.lt", "Goda", true, false], ["svetimas@x.lt", null]];
for (const [email] of users) {
  const r = await admin.auth.admin.createUser({ email, password: "test-pass-123", email_confirm: true });
  if (r.error && !/already/.test(r.error.message)) throw r.error;
}
const m = await admin.from("members").upsert(users.filter((u) => u[1]).map(([email, name, plays, is_admin], i) => ({ email, name, plays, is_admin, sort: i })), { onConflict: "email" });
if (m.error) throw m.error;
const s = await admin.from("settings").update({ unlock_all: true, treats: [{ n: "Šokoladas", q: 2 }, { n: "Mandarinai", q: 3 }] }).eq("id", 1);
if (s.error) throw s.error;
const out = {};
for (const [email] of users) {
  const jar = {};
  const c = createServerClient(URL, PK, { cookies: { getAll: () => Object.entries(jar).map(([name, value]) => ({ name, value })), setAll: (l) => l.forEach(({ name, value }) => { jar[name] = value; }) } });
  const r = await c.auth.signInWithPassword({ email, password: "test-pass-123" });
  if (r.error) throw r.error;
  out[email] = Object.entries(jar).map(([name, value]) => ({ name, value, domain: "localhost", path: "/" }));
}
writeFileSync(process.env.OUT, JSON.stringify(out));
console.log("seeded", Object.keys(out));

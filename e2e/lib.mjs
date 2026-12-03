// Shared by the e2e and persona seeds: local Supabase only, password sign-in stands in for Google.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const { createServerClient } = require("@supabase/ssr");

const URL = process.env.API_URL,
  SR = process.env.SERVICE_ROLE_KEY,
  PK = process.env.PK;
if (!URL || !SR || !PK) throw new Error("API_URL, SERVICE_ROLE_KEY and PK are required");
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(URL))
  throw new Error(`refusing to seed a non-local Supabase: ${URL}`);

export const admin = createClient(URL, SR, { auth: { persistSession: false } });
const PASSWORD = "local-test-only-123";

export const must = (r) => {
  if (r.error) throw r.error;
  return r.data;
};

export async function createUsers(emails) {
  for (const email of emails) {
    const r = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
    if (r.error && !/already/.test(r.error.message)) throw r.error;
  }
}

/* signs each user in and returns the session cookies a browser needs, keyed by email */
export async function sessionCookies(emails) {
  const out = {};
  for (const email of emails) {
    const jar = {};
    const c = createServerClient(URL, PK, {
      cookies: {
        getAll: () => Object.entries(jar).map(([name, value]) => ({ name, value })),
        setAll: (l) =>
          l.forEach(({ name, value }) => {
            jar[name] = value;
          }),
      },
    });
    must(await c.auth.signInWithPassword({ email, password: PASSWORD }));
    out[email] = Object.entries(jar).map(([name, value]) => ({ name, value, domain: "localhost", path: "/" }));
  }
  return out;
}

/* Supabase settings; the Vercel Marketplace integration names the public key either way. Fail fast if missing. */
function need(name: string, v: string | undefined): string {
  if (!v) throw new Error(`Missing environment variable ${name}`);
  return v;
}
export const SUPABASE_URL = need("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_KEY = need(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

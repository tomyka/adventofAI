/* Where to land after sign-in: only a path on this site, never another origin (open redirect). */
export function safeNext(next: string | null, origin: string): string {
  if (!next) return "/";
  let u: URL;
  try {
    u = new URL(next, origin);
  } catch {
    return "/";
  }
  return u.origin === origin ? u.pathname + u.search : "/";
}

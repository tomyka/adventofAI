"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/* more: the end of a label a phone hides (.wide-only), so the tabs fit */
const LINKS = [
  { href: "/", label: "Šiandien", on: (p: string) => p === "/" },
  { href: "/diena", label: "Kurti", on: (p: string) => p.startsWith("/diena") },
  { href: "/istorija", label: "Istorija", on: (p: string) => p.startsWith("/istorija") },
  { href: "/taisykles", label: "Taisyklės", more: " ir prizai", on: (p: string) => p.startsWith("/taisykles") },
];

export function Nav({ admin, waiting }: { admin: boolean; waiting: number }) {
  const p = usePathname();
  return (
    <nav className="tabs" aria-label="Skiltys">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.on(p) ? "page" : undefined}>
          {l.label}
          {l.more && <span className="wide-only">{l.more}</span>}
        </Link>
      ))}
      {admin && (
        <Link href="/admin" aria-current={p.startsWith("/admin") ? "page" : undefined}>
          Admin {waiting > 0 && <span className="qn">{waiting}</span>}
        </Link>
      )}
    </nav>
  );
}

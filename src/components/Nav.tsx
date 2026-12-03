"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Šiandien", on: (p: string) => p === "/" },
  { href: "/diena", label: "Kurti", on: (p: string) => p.startsWith("/diena") },
  { href: "/istorija", label: "Istorija", on: (p: string) => p.startsWith("/istorija") },
  { href: "/taisykles", label: "Taisyklės ir prizai", on: (p: string) => p.startsWith("/taisykles") },
];

export function Nav({ admin, waiting }: { admin: boolean; waiting: number }) {
  const p = usePathname();
  return (
    <nav className="tabs" aria-label="Skiltys">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.on(p) ? "page" : undefined}>
          {l.label}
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

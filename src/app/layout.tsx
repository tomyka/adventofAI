import type { Metadata } from "next";
import { Suspense } from "react";
import { Nunito, Rubik } from "next/font/google";
import Link from "next/link";
import { getFamily } from "@/lib/family";
import { Nav } from "@/components/Nav";
import { UserMenu } from "@/components/UserMenu";
import "./globals.css";

const body = Nunito({ subsets: ["latin", "latin-ext"], weight: ["400", "600", "800"], variable: "--f-body" });
const head = Rubik({ subsets: ["latin", "latin-ext"], weight: ["500", "700", "800"], variable: "--f-head" });

export const metadata: Metadata = { title: "AI advento kalendorius" };

/* who is signed in decides the menu, so it streams in after the static header */
async function HeaderUser() {
  const f = await getFamily();
  if (!f) return null;
  const waiting = f.me?.is_admin
    ? new Set(f.status.map((s) => s.day).filter((d) => !f.evals.some((e) => e.day === d))).size
    : 0;
  return (
    <>
      {f.me && <Nav admin={f.me.is_admin} waiting={waiting} />}
      <UserMenu email={f.email} name={f.me?.name ?? null} admin={!!f.me?.is_admin} />
    </>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="lt" className={`${body.variable} ${head.variable}`}>
      <body>
        <header className="tb">
          <Link className="brand" href="/">
            <span>AI</span> adventas
          </Link>
          <Suspense fallback={null}>
            <HeaderUser />
          </Suspense>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

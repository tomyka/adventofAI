import type { Metadata } from "next";
import { Nunito, Rubik } from "next/font/google";
import Link from "next/link";
import { getFamily } from "@/lib/family";
import { Nav } from "@/components/Nav";
import { UserMenu } from "@/components/UserMenu";
import "./globals.css";

const body = Nunito({ subsets: ["latin", "latin-ext"], weight: ["400", "600", "800"], variable: "--f-body" });
const head = Rubik({ subsets: ["latin", "latin-ext"], weight: ["500", "700", "800"], variable: "--f-head" });

export const metadata: Metadata = { title: "AI advento kalendorius" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const f = await getFamily();
  const waiting = f?.me?.is_admin ? new Set(f.status.map((s) => s.day)).size - f.evals.length : 0;
  return (
    <html lang="lt" className={`${body.variable} ${head.variable}`}>
      <body>
        <header className="tb">
          <Link className="brand" href="/"><span>AI</span> adventas</Link>
          {f?.me && <Nav admin={f.me.is_admin} waiting={Math.max(0, waiting)} />}
          {f && <UserMenu email={f.email} name={f.me?.name ?? null} admin={!!f.me?.is_admin} />}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

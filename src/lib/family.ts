import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import type { Evaluation, Member, Settings, Status } from "./types";

export type Family = {
  email: string;
  me: Member | null;
  members: Member[];
  settings: Settings;
  evals: Evaluation[];
  status: Status[];
};

/* Everything the pages need, read as the signed-in user: the database only returns what this person may see. */
export const getFamily = cache(async (): Promise<Family | null> => {
  const sb = await supabaseServer();
  const { data: claims } = await sb.auth.getClaims();
  const email = String(claims?.claims?.email ?? "").toLowerCase();
  if (!email) return null;
  const [m, s, e, st] = await Promise.all([
    sb.from("members").select("id,email,name,plays,is_admin,hidden,sort").order("sort"),
    sb.from("settings").select("season_year,unlock_all,model,day_models,gemini_days,skill_url,treats").maybeSingle(),
    sb.from("evaluations").select("day,scores,bonus,treats_won,evaluated_at"),
    sb.rpc("submission_status"),
  ]);
  for (const r of [m, s, e, st]) if (r.error) throw new Error(r.error.message);
  const members = (m.data ?? []) as Member[];
  const me = members.find((x) => x.email === email && !x.hidden) ?? null;
  if (!me || !s.data) return { email, me: null, members: [], settings: DEFAULT_SETTINGS, evals: [], status: [] };
  return { email, me, members, settings: s.data as Settings, evals: (e.data ?? []) as Evaluation[], status: (st.data ?? []) as Status[] };
});

const DEFAULT_SETTINGS: Settings = { season_year: 2026, unlock_all: false, model: "", day_models: {}, gemini_days: [], skill_url: null, treats: [] };

/* pages for family members: not signed in goes to the sign-in page, a signed-in stranger sees a "not added yet" page */
export async function requireMember() {
  const f = await getFamily();
  if (!f) redirect("/prisijungti");
  if (!f.me) redirect("/prisijungti?nepriskirta=1");
  return f as Family & { me: Member };
}

export async function requireAdmin() {
  const f = await requireMember();
  if (!f.me.is_admin) redirect("/");
  return f;
}

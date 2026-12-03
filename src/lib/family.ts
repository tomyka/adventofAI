import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import type { AdminMember, Evaluation, Member, Settings, Status } from "./types";

export type Family = {
  email: string;
  me: Member | null;
  /* the caller's role, from is_admin(): members cannot read anyone's role column (#10) */
  admin: boolean;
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
  const [m, s, e, st, id, adm] = await Promise.all([
    sb.from("members").select("id,name,plays,hidden,sort,created_at").order("sort"),
    sb.from("settings").select("season_year,unlock_all,skill_url,treats").maybeSingle(),
    sb.from("evaluations").select("day,scores,bonus,treats_won,treats_closed,evaluated_at"),
    sb.rpc("submission_status"),
    sb.rpc("my_member_id"),
    sb.rpc("is_admin"),
  ]);
  for (const r of [m, s, e, st, id, adm]) if (r.error) throw new Error(r.error.message);
  const members = (m.data ?? []) as Member[];
  /* my_member_id() is null for a stranger and for a member who left */
  const me = members.find((x) => x.id === id.data) ?? null;
  if (!me || !s.data)
    return { email, me: null, admin: false, members: [], settings: DEFAULT_SETTINGS, evals: [], status: [] };
  return {
    email,
    me,
    admin: adm.data === true,
    members,
    settings: s.data as Settings,
    evals: (e.data ?? []) as Evaluation[],
    status: (st.data ?? []) as Status[],
  };
});

const DEFAULT_SETTINGS: Settings = { season_year: 2026, unlock_all: false, skill_url: null, treats: [] };

/* pages for family members: not signed in goes to the sign-in page, a signed-in stranger sees a "not added yet" page */
export async function requireMember() {
  const f = await getFamily();
  if (!f) redirect("/");
  if (!f.me) redirect("/prisijungti?nepriskirta=1");
  return f as Family & { me: Member };
}

export async function requireAdmin() {
  const f = await requireMember();
  if (!f.admin) redirect("/");
  return f;
}

/* full member rows with emails and roles, for the admin's member list only */
export async function adminMembers(): Promise<AdminMember[]> {
  await requireAdmin();
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("admin_members");
  if (error) throw new Error("Nepavyko įkelti dalyvių.");
  return (data ?? []) as AdminMember[];
}

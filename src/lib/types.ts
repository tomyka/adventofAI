import type { AiTool } from "./tool";

/* What every member may read about the family (#10): no emails, no roles. */
export type Member = {
  id: string;
  name: string;
  plays: boolean;
  hidden: boolean;
  sort: number;
  created_at: string;
  /* R-36: the AI tool this member uses; the admin sets it */
  ai_tool: AiTool;
};
/* A full row, read only by an admin through admin_members(). */
export type AdminMember = Member & { email: string; is_admin: boolean };
export type Treat = { n: string; q: number };
export type Settings = {
  season_year: number;
  unlock_all: boolean;
  skill_url: string | null;
  treats: Treat[];
};
export type Evaluation = {
  day: number;
  scores: Record<string, number[]>;
  bonus: Record<string, boolean>;
  treats_won: Record<string, string>;
  /* set by the database once a re-score follows a spin: nobody spins for this day again (R-14) */
  treats_closed: boolean;
  evaluated_at: string;
};
export type Status = {
  day: number;
  member_id: string;
  submitted_at: string;
  edited_at: string | null;
  bonus: boolean;
};
export type Submission = {
  day: number;
  member_id: string;
  link: string | null;
  what: string | null;
  prompt: string | null;
  bonus: boolean;
  submitted_at: string;
  edited_at: string | null;
};

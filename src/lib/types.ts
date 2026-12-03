export type Member = { id: string; email: string; name: string; plays: boolean; is_admin: boolean; hidden: boolean; sort: number };
export type Treat = { n: string; q: number };
export type Settings = {
  season_year: number;
  unlock_all: boolean;
  model: string;
  day_models: Record<string, string>;
  gemini_days: number[];
  skill_url: string | null;
  treats: Treat[];
};
export type Evaluation = {
  day: number;
  scores: Record<string, number[]>;
  bonus: Record<string, boolean>;
  treats_won: Record<string, string>;
  evaluated_at: string;
};
export type Status = { day: number; member_id: string; submitted_at: string; bonus: boolean };
export type Submission = {
  day: number; member_id: string; link: string | null; what: string | null; prompt: string | null;
  bonus: boolean; html: string | null; img: string | null; submitted_at: string;
};

import "server-only";
import { cache } from "react";
import { supabaseServer } from "./supabase/server";
import type { Piece } from "./letter";

type Row = Piece & { rank: number };

/* Read as the signed-in user: row level security returns only the pieces this person may see (an admin sees all). */
const rows = cache(async (): Promise<Row[]> => {
  const sb = await supabaseServer();
  const { data, error } = await sb.from("letter_pieces").select("piece,text,rank").order("piece");
  if (error) throw new Error("Nepavyko įkelti laiško.");
  return (data ?? []) as Row[];
});

/* the whole letter, for the admin form */
export const getLetterText = async () => (await rows()).map((p) => p.text).join("");

/* the pieces that are back after `revealed` scored days; filtered here too, so an admin's own pages do not spoil the puzzle */
export const getRevealed = async (revealed: number): Promise<Piece[]> =>
  (await rows()).filter((p) => p.rank <= revealed).map(({ piece, text }) => ({ piece, text }));

/* The secret letter to Santa, torn into 24 pieces (#14). Pure functions; the database decides who sees which piece. */
export const PIECES = 24;
export const COLS = 4;
/* about 20 characters per piece, so the text stays readable inside the picture */
export const LETTER_MAX = 480;
export const BLANK = "____";
/* same limit as the letter_pieces.text check in the database */
export const PIECE_MAX = 120;

export type Piece = { piece: number; text: string };

/* Splits in reading order; every piece keeps the spaces and line breaks after its words, so the pieces join back exactly. */
export function splitLetter(raw: string): { ok: true; pieces: string[] } | { ok: false; error: string } {
  const text = raw.trim();
  if (text.length > LETTER_MAX) return { ok: false, error: `Laiškas per ilgas: daugiausia ${LETTER_MAX} ženklų.` };
  const words = text.match(/\S+\s*/g) ?? [];
  if (words.length < PIECES) return { ok: false, error: `Laiške turi būti bent ${PIECES} žodžiai.` };
  const n = words.length;
  const pieces = Array.from({ length: PIECES }, (_, i) =>
    words.slice(Math.floor((i * n) / PIECES), Math.floor(((i + 1) * n) / PIECES)).join(""),
  );
  if (pieces.some((p) => p.length > PIECE_MAX)) return { ok: false, error: "Laiške yra per ilgas žodis." };
  return { ok: true, pieces };
}

/* ranks[i] = when piece i+1 comes back (1 = first scored day); Fisher-Yates with an injected random source */
export function shuffleRanks(random: () => number): number[] {
  const r = Array.from({ length: PIECES }, (_, i) => i + 1);
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/* Editing the letter keeps the order pieces come back in, so a fix never shows anyone more than one piece per
   scored day; only a missing or broken order is shuffled anew. */
export function ranksFor(existing: number[] | null, random: () => number): number[] {
  const ok = existing?.length === PIECES && [...existing].sort((a, b) => a - b).every((r, i) => r === i + 1);
  return ok ? existing : shuffleRanks(random);
}

/* the letter as far as it can be read: missing stretches become one blank to guess */
export function readingLine(visible: Piece[]): string {
  const by = new Map(visible.map((p) => [p.piece, p.text.trim()]));
  const out: string[] = [];
  for (let i = 1; i <= PIECES; i++) {
    const t = by.get(i);
    if (t) out.push(t);
    else if (out[out.length - 1] !== BLANK) out.push(BLANK);
  }
  return out.join(" ").replace(/\s+/g, " ");
}

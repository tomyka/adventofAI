# Torn letter to Santa - design

Date: 2026-12-03
Status: approved by the owner (2026-12-03)
Issue: #14

## Problem

The progress picture is a straw garden (Kabantis sodas) tied to the old Dream
Loom story. The owner wants a puzzle instead: a secret letter to Santa, torn
into 24 pieces, that the family puts back together one scored day at a time.

## Decisions (owner, 2026-12-03)

- The admin writes the letter text in Admin. It is a real secret: participants
  cannot read pieces that have not come back, not even through the API.
- The picture is a paper letter torn into 24 jigsaw pieces, 4 columns x 6 rows.
- Pieces come back in a scattered order, so the text has gaps to guess.
- The straw garden is removed (component, 3D data, CSS).

## Story

Kažkas mūsų šeimoje parašė slaptą laišką Kalėdų Seneliui. Pilkasis Nuobodis
jį suplėšė į 24 skiautes ir išbarstė po užduotis. Each scored day returns one
piece; on Kūčios the letter is whole and can be sent. The four AI elves stay as
helpers. Story page text and the day lines that mention straws or the loom are
rewritten (see "Copy").

## Data

New migration `supabase/migrations/20261204000000_letter.sql`:

```sql
create table public.letter_pieces (
  piece int primary key check (piece between 1 and 24),      -- place in the grid, reading order
  text text not null check (length(text) between 1 and 120),
  rank int not null check (rank between 1 and 24),           -- order it comes back in
  constraint letter_rank_unique unique (rank) deferrable initially deferred
);
```

- Revealed count = number of rows in `evaluations` (scored days), from a
  security definer function `public.letter_revealed()`.
- RLS: admin selects and writes all rows; a member selects rows with
  `rank <= public.letter_revealed()`; nobody else reads anything.
- Re-scoring a day does not change the count. Deleting an evaluation (not in
  the UI today) would hide a piece again; that is acceptable.

## Splitting and shuffling (pure, `src/lib/letter.ts`)

- `splitLetter(text)`: trim; tokens are `/\S+\s*/g` (a word with the spaces or
  line breaks after it), so joining the pieces gives the text back exactly.
  Needs at least 24 words and at most 480 characters (about 20 characters per
  piece, readable in the picture). Piece i (0-based) gets tokens
  `floor(i*n/24)` to `floor((i+1)*n/24)`.
- `shuffleRanks(random)`: Fisher-Yates over 1..24 with an injected
  `random: () => number`; the action passes a `crypto.getRandomValues` source.
- `readingLine(pieces)`: the 24 pieces in grid order, missing ones as `____`,
  for the readable text under the picture.

## Admin

- Server action `saveLetter(text)`: `admin()`, zod (string, trimmed),
  `splitLetter`, `ranksFor(existing ranks)`, one upsert of 24 rows (atomic;
  the deferred unique constraint allows swapping ranks).
- The first save picks a random order; later edits keep it (`ranksFor`).
  Changed after the security review: reshuffling on every edit would let a
  participant who remembers the old pieces see more than one new piece per
  scored day.
- A box "Slaptas laiškas Kalėdų Seneliui" in Admin: textarea with the current
  text (pieces joined), character counter, save button. When pieces have
  already come back, a note says the order stays the same, so a fix also
  shows in pieces that are already back.

## Picture (`src/components/Letter.tsx`)

- Server side (`src/lib/letter-data.ts`, server-only) reads the visible rows
  as the signed-in user, so RLS decides what arrives in the browser.
- A paper sheet: SVG 400x600, one jigsaw path per piece (tabs and blanks fixed
  per edge), revealed pieces filled as paper with their text, missing ones as a
  dark hole with a dashed outline.
- Pieces new since the last visit (piece ids kept in `localStorage`
  `aiadv_letter`) snap in with an animation; reduced motion shows them still.
- Under the picture: "Kol kas galima perskaityti:" and the reading line, plain
  text, readable at 150% zoom and by screen readers.
- No letter yet: blank pieces; only an admin sees "Parašykite laišką Admin
  skiltyje." Participants see "Laiškas dar laukia rašytojo." (no Admin link).
- Shown on the home page (instead of the straw garden aside) and on the story
  page.

## Copy

- Story page title: "Istorija: Suplėšytas laiškas", three paragraphs as in
  "Story" above, with the elves and the crew line kept.
- Day lines (`ST`): 1 "Pirma laiško skiautė paslėpta pokalbyje. ...", 16
  "Nuobodis nemėgsta muzikos. Sukurk instrumentą ir pagrok!", 22 "Liko trys
  skiautės. ...", 23 "Laiškas jau beveik sveikas! ...", 24 "Paskutinė
  skiautė - tavo premjera. Šiandien laiškas vėl sveikas ir keliauja pas
  Kalėdų Senelį!". Any other line that mentions straws or the loom is
  changed the same way.
- `CLAUDE.md` intro: "Kabantis sodas progress art" becomes "torn letter
  puzzle".

## Testing

- pgTAP (`supabase/tests/database/letter.test.sql`): participant sees 0 pieces
  with 0 scored days and exactly N after N; participant cannot insert or
  update; stranger and anonymous read nothing; admin reads all 24 and writes.
- Unit (`src/lib/letter.test.ts`): split gives 24 non-empty pieces that join
  back to the text; too few words and too long text are refused; shuffle is a
  permutation of 1..24; reading line puts `____` for missing pieces.
- e2e walkthrough: admin saves a letter; a participant's home page shows as
  many pieces with text as there are scored days.
- Security review (new table, RLS, admin action).

## Rollout

The migration goes to production with `supabase db push` before the push that
needs it (owner's yes). The home page change waits until the welcome-page work
(#11, #12) touching `src/app/page.tsx` and `globals.css` is committed.

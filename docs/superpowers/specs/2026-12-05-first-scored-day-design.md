# First scored day - design

Date: 2026-12-05
Status: approved by the owner on 2026-12-05 (R-34). Built in #32.

## Problem

The first week is for getting used to Gemini. Scoring and hand-ins are noise for
an 11-year-old on day 1, and the day page showed too much (a seven step Gemini
guide, hand-in, bonus, scoring). The owner wants scoring to start on day 6.

## Decisions (owner, 2026-12-05)

1. Days 1 to 5 carry the task only: no hand-in, no points, no bonus, no wheel.
   The day page shows the task and a short Gemini button, and the text copied
   to Gemini has no hand-in or bonus lines.
2. The order of R-33 holds on every day (R-35). On days 1 to 5 a day is finished
   with one click, "Atlikau užduotį", which stores a hand-in row with the text
   "Atlikta" (`markDone` action); nothing of it is scored or shown. Only day 1
   needs just its date. The first draft of this change dropped the order up to
   day 6; `20261206110000_day_order_for_all_days.sql` restores it.
3. The first scored day brings back the pieces of days 1 to 5 as well
   (`pieces back = scored days + 5`, at most 24), so the letter is whole on day 24.
4. The Gemini guide no longer explains signing in.

## Where it lives

- `src/lib/game.ts`: `FIRST_SCORED_DAY`, `isScoredDay`, `piecesBack`; `handInOpen`
  and `dayUnlocked` follow R-34. Pages and actions call them.
- Database: `first_scored_day()`, `day_unlocked()` and `letter_revealed()` in
  `20261206100000_first_scored_day.sql`. The database does not refuse a hand-in
  for days 1 to 5 (the app no longer offers it, and nobody can score it);
  the server actions refuse it and scoring of those days.
- Days 1 to 5 page: `diena/[d]/page.tsx` renders a page without the hand-in
  column; `GeminiPanel scored={false}` is three short steps.

## Production

The migration must reach production before the app change matters for day 6:
without it the database keeps day 6 locked until day 5 is handed in.
```
supabase db push --db-url <POSTGRES_URL_NON_POOLING>
```

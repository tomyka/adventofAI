# Days unlock in order - design

Date: 2026-12-05
Status: approved by the owner on 2026-12-05 (two choices below). Built in #28.

## Problem

Days opened by their date only, so a player could skip a day and still do the
next one. The owner wants a day to unlock only when the day before is done.

## Rule (R-33)

A player may hand in day N (N > 1) when both hold:

1. the date of day N has come (`day_open`, unchanged), and
2. the day before is done: the player handed in day N-1, or day N-1 is closed.

Day 1 needs only its date. Choices by the owner:

- The order is in addition to the date, not instead of it: nobody runs ahead of
  the calendar, so the team day (20) and the premiere (24) stay on their dates.
- A day closed by scoring counts as done even if the player never handed it in
  (a missed day). Without this a player whose day was published would be stuck
  for the rest of the month.

## Details

- `unlock_all`, the admin's test switch, skips the order as it skips the date.
- Only new hand-ins follow the order. Editing an earlier hand-in is not affected,
  and nothing that already exists is removed.
- The rule is per player: it looks at that player's own hand-ins.
- Someone who does not play (an admin who only scores) has nothing to hand in, so
  for them only the date counts and every opened day opens as before. A playing
  admin follows the order like everyone else; the admin still reads the task of a
  locked day (R-25).
- Scoring, winners, treats and the torn letter do not change.

## Where it lives

- SQL (`supabase/migrations/20261206000000_day_unlock_order.sql`):
  `day_unlocked(d)` and the `subs_insert` policy. This is the rule that holds
  against a malicious client. pgTAP: `supabase/tests/database/day_unlock_order.test.sql`
  (a player, another player, a closed day, the admin, the test switch, the date,
  anonymous).
- TypeScript (`src/lib/game.ts`): `dayUnlocked` and `catchUpDays` (now the first day
  the player can hand in). Unit tests in `game.test.ts`.
- Screens: the day page (a day locked by order says "Pirma pateik N dieną" and links
  to the day to do; the day list and the previous/next buttons follow it), and the
  home page (the start button goes to the first day the player can do; the
  calendar strip marks days locked by order).

## Rollout

The migration changes the production database, which waits for the owner's yes
(`docs/deploy.md`: `supabase db push` before the push that needs it). Until it is
applied the screens already follow the order, but the database would still accept
a skipped day from someone who bypasses the screens. Once it is applied, an old
version of the screens would let a player open a day that the database then
refuses, so apply the migration first when deploying together.

When it goes live, a player who has skipped a day finds the later days locked until
they hand in the skipped one (or the admin publishes it).

## Not verified

The behaviour on real family data, and how the families react when a skipped day
blocks the next ones.

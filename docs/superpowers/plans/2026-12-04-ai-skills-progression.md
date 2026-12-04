# AI skills progression - plan

Spec: `docs/superpowers/specs/2026-12-04-ai-skills-progression-design.md` (approved 2026-12-04). Issue #21.

## Steps

1. Record the rulings R-26 (progression and weekends) and R-27 (random language,
   recipe day) in `docs/owner-rulings.md`.
2. `src/lib/content.ts`: reorder days 13 to 19, write days 14, 18 and 19, raise
   the bonus of days 5, 12, 16 and the core of day 21, set minutes on the weekend
   days, add the `lang` field and `LANGS`, move the story lines with their tasks.
3. `src/lib/game.ts`: `languageFor` and `taskFor`.
4. Use `taskFor` where task text is shown: `TaskDetails`, the day page, the home
   page and `dayText` (the text copied into Gemini).
5. Tests in `content.test.ts` and `elf.test.ts`: titles and order, weekend days
   and minutes for 2026, only the language day (16 after #22) carries a language, placeholders filled,
   a stable and varied language per player.
6. Checks from `CLAUDE.md`, then `pnpm e2e`, then push to `main`.

## Out of scope

Database, scoring, new screens. A player with no language task sees nothing new.

## Weekly themes (#22)

The owner then asked for weekly themes (R-28): the days were reordered again, the
poem and song went to the first weekend, a game and a video to the second, and
three tasks lost their slot. The final order and reasons are in the spec; the order
is pinned by `content.test.ts`.

## Beginners and the weeks again (#25)

The owner then set new week themes (R-30) and reminded that the players have
almost never used AI (R-31). Week 1 became techniques (a tour of what Gemini can
do, follow-ups, the four request steps, safety, a precise poem, a song where
Gemini interviews the player), week 2 creativity across text, images, music, a game
and a video, week 3 putting skills together (tools, a logic game, the team day).
The order is pinned by `content.test.ts`; the reasons are in the spec.

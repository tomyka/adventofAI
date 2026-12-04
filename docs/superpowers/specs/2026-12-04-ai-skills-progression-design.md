# AI skills progression - design

Date: 2026-12-04
Status: approved by the owner on 2026-12-04, with changes (below). Built in #21.

## Problem

The owner wants participants to learn AI use broadly, not to circle around
Christmas. The 24 days should take players gradually through different areas of
AI use and towards harder work in unknown territory: a skill they do not have, a
language they do not know. Before this change almost every task had a Christmas
subject, and the middle of the month did not ask more of the player than the
first days did.

## Decisions (owner, 2026-12-04)

1. Difficulty rises inside R-19: one task per day for everyone (6 to 71), the
   core step stays doable by a beginner with help, the bonus is the stretch.
   What grows through the month is how much the player does alone.
2. Christmas and the elves stay: the elf story lines, the torn letter (R-21) and
   the Kūčios finale remain the frame. Christmas is the setting where it fits,
   never the reason for a task.
3. Kūčių burtai is replaced by a new, unique Kūčios-compatible recipe.
4. The unknown language is a foreign language, and each player gets a random one.
5. Weekends are more challenging: the longest, most demanding tasks sit on
   Saturdays and Sundays.

## Difficulty ladder

Each day has a level 1 to 5 (how much the player does alone):

| Level | The player ... |
| --- | --- |
| 1 | follows Gemini and says what they thought |
| 2 | directs Gemini with a precise request |
| 3 | checks what Gemini says against another source |
| 4 | works in something new to them, with checks built in |
| 5 | combines earlier skills, finishes and presents |

Four phases of the month: A (days 1 to 6, levels 1 to 2) ask and direct; B (7 to
12, levels 2 to 3) everyday use and checking; C (13 to 19, levels 3 to 4) unknown
territory; D (20 to 24, levels 4 to 5) combine and ship. Inside that climb every
week has a rhythm: lighter weekdays, a long and demanding weekend.

## Weekends

For the season year 2026 the weekend days are 5, 6, 12, 13, 19 and 20 (Saturday
and Sunday). Their tasks take 40 minutes or more (60 for four of them) and carry
the heaviest bonuses; weekday tasks average about 34 minutes. Two weekend days
are fixed by earlier rulings: day 6 "Taip ar ne" (R-20) and day 20 the team day
(R-22).

Weekends depend on `settings.season_year`: the tasks are fixed data, so changing
the year moves the weekends away from these days. `content.test.ts` asserts the
2026 weekend days and their minutes, so a change of year fails loudly and the
order has to be planned again.

## The language day (R-27)

Day 14 "Nežinoma kalba": each player learns 5 words and a Christmas greeting in
a foreign language picked at random for them, and greets the family in the evening.

- Pool: 16 languages in `LANGS` (`content.ts`), none widely spoken in Lithuania.
- Pick: `languageFor(memberId, seasonYear)` in `game.ts`, a stable hash. Same
  player, same language every time; no stored state, no database change; a
  newcomer does not shift anyone else's language. Two players may get the same
  language; that is fine.
- The task text has `{kalba}`, `{kalbos}` and `{kalbą}` placeholders. `taskFor()`
  fills them, and the day page, the home page, the locked-day view for an admin
  and the text copied into Gemini all use it, so every place shows the same
  language.
- A player who already knows the language is told to ask Gemini for another.
- The bonus asks the player to check one word in another source, the fact-check
  skill from day 4 in a new setting.

## Areas of AI use covered (each at least once)

Conversation, prompt precision, writing from own material, images, fact-checking,
games and voice, planning with constraints, photo understanding, safety and
scams, building in Canvas, a foreign language, learning a skill from nothing,
inventing within a tradition's rules, long text, deep research with sources,
improving a build, working as a team, presenting. Data and charts were drafted
and dropped when the recipe took the slot; they can come back if wanted.

## What does not change

- Day 6 "Taip ar ne" and day 10 "Šeimos kahoot" (R-20), the team day (20, R-22)
  and the double-points finale (24). The flags live on the day in `content.ts`.
- The torn letter and its 24 pieces (R-21): only the story lines of moved days
  change.
- Task rules 1 to 6 of `2026-12-03-tasks-for-all-ages-design.md`: share link
  plus a sentence, no personal data, tasks speak of Gemini and not of the elf,
  menu names checked.
- Scoring criteria and the database.

## The 24 days

Weekend days are marked W (2026). The task text itself lives in `content.ts`.

| Day | Title | Area | Level | W | Change |
| --- | --- | --- | --- | --- | --- |
| 1 | Labas, Gemini | conversation | 1 |  | kept |
| 2 | Tikslus prašymas | prompt precision | 1 |  | kept |
| 3 | Šeimos Kalėdų istorija | writing from own words | 1 |  | new in #20 |
| 4 | Faktų detektyvas | fact-checking | 2 |  | kept |
| 5 | Neegzistuojantis žvėris | images | 2 | W | 45 min, bonus adds a story |
| 6 | Taip ar ne | game, voice | 2 | W | 40 min (R-20) |
| 7 | Šventinė vakarienė | planning with limits | 2 |  | kept |
| 8 | Gyvas atvirukas | first Canvas build | 3 |  | kept |
| 9 | Ką mato Gemini? | photo understanding | 3 |  | kept |
| 10 | Šeimos kahoot | Canvas, game design | 3 |  | kept (R-20) |
| 11 | Sukčių žinutė | safety, scams | 3 |  | kept |
| 12 | Pagauk snaigę | Canvas, game logic | 3 | W | 60 min, bonus: speeds up |
| 13 | Stalo žaidimas | design, family play | 3 | W | moved from 14 |
| 14 | Nežinoma kalba | foreign language, random per player | 3 |  | new (R-27) |
| 15 | Komiksas | image consistency, story | 3 |  | kept |
| 16 | Paaiškink paprastai | long text, summary | 3 |  | moved from 17, bonus: find what Gemini missed |
| 17 | Pakeisk savo žaidimą | improving a build | 4 |  | moved from 18 |
| 18 | Naujas Kūčių patiekalas | rules of a tradition, recipe | 4 |  | new, replaces Kūčių burtai |
| 19 | Išmok nuo nulio | learning a skill from nothing | 4 | W | new, 60 min |
| 20 | Komandos diena | team build | 4 | W | kept (R-22) |
| 21 | Dovanų tyrėjas | deep research, sources | 4 |  | core now names the source of each suggestion |
| 22 | Didžiojo projekto planas | planning a project | 4 |  | kept |
| 23 | Gamyba ir šlifavimas | polish, testing | 5 |  | kept |
| 24 | Kūčių premjera | present | 5 |  | kept (double points) |

Gone: "Gemini mokytojas" (the tutor idea moved into days 14 and 19, where it has
something to teach), "Kalėdinis pianinas" and "Kūčių burtai" (more Canvas toys
when the month already has several builds).

Story lines (`ST`) travel with their tasks; the lines of days 14, 18 and 19 are
new.

## Not verified

Gemini's behaviour for each of the 16 languages and for a Kūčios recipe was not
tried on a real family account. The menu name used on day 19 ("Pagalba mokantis")
is the one verified for #15. The family should try the language and recipe days
once before the season, as for #15.

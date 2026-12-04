# AI skills progression - design

Date: 2026-12-04
Status: approved by the owner on 2026-12-04, reorganised by weekly themes the same day. Built in #21 and #22.

## Problem

The owner wants participants to learn AI use broadly, not to circle around
Christmas, and to be taken gradually from simple chat to harder work in unknown
territory (a skill they do not have, a language they do not know).

## Decisions (owner, 2026-12-04)

1. Difficulty rises inside R-19: one task per day for everyone (6 to 71), the
   core step stays doable by a beginner with help, the bonus is the stretch.
2. Christmas and the elves stay as the frame (story lines, torn letter R-21, the
   Kūčios finale). The skill is the point of each day.
3. The unknown language is a foreign language, random per player (R-27).
4. Weekends are more challenging: the longest, most demanding tasks sit on
   Saturdays and Sundays.
5. The weeks have themes (R-28):
   - Week 1: interaction with Gemini, and security. Poem on Saturday, song on Sunday.
   - Week 2: images, drawing, everything visual. A game and a video on the weekend.
   - Week 3: recipes, Kūčios related items, learning a skill, and similar.
   - Week 4: research, plan, polish, premiere (unchanged).

## The weeks of 2026

December 1 2026 is a Tuesday, so the weeks are 1 to 6 (Tue to Sun), 7 to 13,
14 to 20 and 21 to 24 (Mon to Thu). Weekend days: 5, 6, 12, 13, 19, 20. Their tasks
take 45 minutes or more (60 for four) against about 33 for a weekday. Weekends
depend on `settings.season_year`; `content.test.ts` asserts the 2026 weekend days
and their minutes, so a change of year fails loudly.

| Day | Date | Title | What it teaches | W |
| --- | --- | --- | --- | --- |
| 1 | Tue 1 | Labas, Gemini | talking to Gemini | |
| 2 | Wed 2 | Pataisyk atsakymą | improving an answer with follow-up remarks | |
| 3 | Thu 3 | Faktų detektyvas | checking Gemini | |
| 4 | Fri 4 | Sukčių žinutė | security: spotting scams | |
| 5 | Sat 5 | Tikslus prašymas | a precise request, the poem | W |
| 6 | Sun 6 | Kalėdinė daina | writing a song to a known tune | W |
| 7 | Mon 7 | Neegzistuojantis žvėris | images | |
| 8 | Tue 8 | Gyvas atvirukas | a moving card in Canvas | |
| 9 | Wed 9 | Ką mato Gemini? | Gemini reads a photo | |
| 10 | Thu 10 | Komiksas | drawing a story | |
| 11 | Fri 11 | Mano piešinys | your own drawing, polished | |
| 12 | Sat 12 | Šeimos kahoot | a game, built in Canvas (R-20 quiz) | W |
| 13 | Sun 13 | Kalėdinis filmukas | a short video | W |
| 14 | Mon 14 | Šventinė vakarienė | planning a Kūčios dinner | |
| 15 | Tue 15 | Šeimos Kalėdų istorija | a family story from a memory | |
| 16 | Wed 16 | Nežinoma kalba | a random foreign language (R-27) | |
| 17 | Thu 17 | Paaiškink paprastai | long text, summary | |
| 18 | Fri 18 | Naujas Kūčių patiekalas | a new meatless Kūčios recipe | |
| 19 | Sat 19 | Išmok nuo nulio | learning a skill from nothing | W |
| 20 | Sun 20 | Komandos diena | everyone builds one game (R-22) | W |
| 21 | Mon 21 | Dovanų tyrėjas | deep research with sources | |
| 22 | Tue 22 | Didžiojo projekto planas | planning the project | |
| 23 | Wed 23 | Gamyba ir šlifavimas | polish and test | |
| 24 | Thu 24 | Kūčių premjera | present (double points) | |

The task text lives in `content.ts`; the story lines (`ST`) travel with their days.

## What moved or went

- R-20 named day 6 "Taip ar ne" and day 10 the Kahoot quiz. The quiz stays,
  now on day 12 (R-28). "Taip ar ne" is dropped for now (R-29): playing it
  against Gemini has no point. The owner's idea was a task to create the game,
  which can come back later. Day 2 is now "Pataisyk atsakymą": the player asks for
  a short greeting and improves it with three follow-up remarks, which pairs with
  day 5 (asking precisely at the start) and teaches that a chat can be steered.
- Dropped to make room: "Pagauk snaigę", "Stalo žaidimas" and "Pakeisk savo
  žaidimą" (the build-and-improve pair). Earlier in the day: "Gemini mokytojas",
  "Kalėdinis pianinas", "Kūčių burtai" and the data and charts idea. The skill of
  improving a build lives on in day 23 (fix what testers found) and in the quiz.
- New: Kalėdinė daina, Mano piešinys, Kalėdinis filmukas, Nežinoma kalba, Naujas
  Kūčių patiekalas, Išmok nuo nulio, Šeimos Kalėdų istorija.

## The language day (R-27)

Day 16: each player learns 5 words and a Christmas greeting in a foreign language
picked at random for them and greets the family in the evening.

- Pool: 16 languages in `LANGS`. Pick: `languageFor(memberId, seasonYear)`, a stable
  hash, so no state is stored and a newcomer does not shift anyone's language.
- The text has `{kalba}`, `{kalbos}` and `{kalbą}`; `taskFor()` fills them in the
  day page, the home page, the admin view of a locked day and the text copied
  into Gemini.

## Video and music: child accounts

Searching the web on 2026-12-04 (not Google's own help page, so unconfirmed):
video creation in the Gemini app needs a Google AI Pro or Ultra plan and is not
available to under-18 accounts; music creation is 18 and over and its supported
languages do not include Lithuanian. The players include children, so:

- Day 13 (video): the core is a 3-scene script written with Gemini, which any
  account can do. The 8-second video is made on the player's account if the
  video tool is there, otherwise on an adult's account, and if neither works the
  player hands in 3 pictures (the task text says so; a test pins it).
- Day 6 (song): the core is lyrics for a tune the family knows, which they sing.
  No music generation is used.

## Not verified

- The video tool name and whether a child account has it (above).
- Gemini's behaviour for each of the 16 languages and for a Kūčios recipe.
- Image editing from a photographed drawing (day 11) uses the same upload
  button as day 9, whose label was checked in #15.
The family should try days 11, 13, 16 and 18 once before the season.

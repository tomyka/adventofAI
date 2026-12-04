# AI skills progression - design

Date: 2026-12-04
Status: approved by the owner on 2026-12-04, reshaped the same day by weekly themes (R-30) and a beginner principle (R-31). Built in #21, #22 and #25.

## Problem

The owner wants participants to learn AI use broadly, not to circle around
Christmas, and to be taken gradually from a first chat to bigger work in unknown
territory (a skill they do not have, a language they do not know). The players
have almost never used AI and do not know what it can do or how to use it.

## Principles

1. Beginners first (R-31). Day 1 shows what Gemini can and cannot do. Every
   technique comes with a fill-in example the player can copy. Each new tool
   (Canvas, photo upload, Deep Research, video) is explained where it first
   appears. Difficulty rises slowly; a task is harder only after its technique has
   been practised.
2. Difficulty rises inside R-19: one task per day for everyone (6 to 71), the core
   step is doable by a beginner with help, the bonus is the stretch.
3. Christmas and the elves stay as the frame (story lines, torn letter R-21, the
   Kūčios finale). The skill is the point of each day.
4. The unknown language is a foreign language, random per player (R-27).
5. Weekends (Saturday and Sunday) carry the longest, most demanding tasks.

## The four request steps (R-31)

Introduced on day 2 and reused whenever the player asks Gemini for something that
matters:

1. Kas aš esu (who I am: age, situation, no name).
2. Kuo Gemini turi būti (the role Gemini plays: expert, poet, cook).
3. Ko noriu (the task, and for whom).
4. Kaip turi atrodyti atsakymas (form, length, tone, limits).

Each task's first message to Gemini (`p`) shows the steps with "Esu (...)" and
"Būk ...", so a beginner copies a working example. The ladder for week 1:

| Day | Step of the ladder |
| --- | --- |
| 1 | what Gemini can and cannot do (a tour, no technique yet) |
| 2 | follow-up remarks, then the four steps, and check one fact, because Gemini sometimes gets facts wrong |
| 3 | work on the player's own text: a summary, a table and a simple explanation, then ask Gemini what it left out |
| 4 | the steps for safety: recognising scams |
| 5 | all four steps plus two follow-ups: the poem |
| 6 | all four steps, and Gemini interviews the player first: the song |

Later tasks reuse the steps: the dinner plan (14), the recipe (18), research (21),
the project plan (22).

## The weeks of 2026

December 1 2026 is a Tuesday. Weekend days: 5, 6, 12, 13, 19, 20 (45 to 60
minutes; weekdays average about 36). Weekends depend on `settings.season_year`;
`content.test.ts` asserts the 2026 weekend days and their minutes.

| Day | Date | Title | What it is | W |
| --- | --- | --- | --- | --- |
| 1 | Tue 1 | Labas, Gemini | a tour of what Gemini can and cannot do | |
| 2 | Wed 2 | Kas aš, kas Gemini | follow-ups, roles, the four steps, one fact checked (40 min) | |
| 3 | Thu 3 | Paaiškink paprastai | own text: summary, table, simple explanation, "what did you leave out?" | |
| 4 | Fri 4 | Sukčių žinutė | security: scams, with the four steps | |
| 5 | Sat 5 | Tikslus prašymas | the poem, a precise request and two corrections | W |
| 6 | Sun 6 | Kalėdinė daina | the song, Gemini asks the player first | W |
| 7 | Mon 7 | Šeimos Kalėdų istorija | text: a family story from a memory | |
| 8 | Tue 8 | Neegzistuojantis žvėris | images | |
| 9 | Wed 9 | Kalėdinis pianinas | music: a piano built in Canvas (explains Canvas) | |
| 10 | Thu 10 | Komiksas | images and story | |
| 11 | Fri 11 | Mano piešinys | the player's own drawing, polished (photo upload) | |
| 12 | Sat 12 | Šeimos kahoot | a game, built in Canvas | W |
| 13 | Sun 13 | Kalėdinis filmukas | a video | W |
| 14 | Mon 14 | Šventinė vakarienė | planning a Kūčios dinner with the four steps | |
| 15 | Tue 15 | Nežinoma kalba | a random foreign language | |
| 16 | Wed 16 | Kalbų kortelės | a tool: flashcards for the words of day 15 | |
| 17 | Thu 17 | Išmok nuo nulio | learning a skill from nothing | |
| 18 | Fri 18 | Naujas Kūčių patiekalas | a recipe, checked with an elder, with a picture | |
| 19 | Sat 19 | Kryžiukai ir nuliukai | a logic game against the computer | W |
| 20 | Sun 20 | Komandos diena | everyone builds one game (R-22) | W |
| 21 | Mon 21 | Dovanų tyrėjas | deep research with sources | |
| 22 | Tue 22 | Didžiojo projekto planas | a project plan with the four steps | |
| 23 | Wed 23 | Gamyba ir šlifavimas | polish and test | |
| 24 | Thu 24 | Kūčių premjera | present (double points) | |

Week 3 combines what was learned: the flashcards use the words of day 15 and a
tool built in Canvas; the recipe adds an elder's check and a picture; the logic
game adds reasoning (how the computer chooses a move) to a Canvas build.

## What moved or went

- Gone: "Taip ar ne" (R-29, no point playing it against Gemini; a task to create
  the game may come back), "Faktų detektyvas" (its checking step lives in day 2 and
  in the bonuses of days 15 and 21), "Gyvas atvirukas", "Ką mato Gemini?" (photo
  upload is practised on day 11), "Pagauk snaigę", "Stalo žaidimas", "Pakeisk savo
  žaidimą", "Kūčių burtai", "Gemini mokytojas".
- Merged (R-32): "Pataisyk atsakymą" (follow-up remarks) went into day 2 together
  with the roles day, because separately both were too light.
- Back: "Kalėdinis pianinas" (week 2 music) and "Paaiškink paprastai", now a heavier
  day 3 about the player's own text.
- New: Kas aš, kas Gemini, Kalėdinė daina, Mano piešinys, Kalėdinis filmukas,
  Nežinoma kalba, Kalbų kortelės, Išmok nuo nulio, Naujas Kūčių patiekalas,
  Kryžiukai ir nuliukai.

## The language day (R-27)

Day 15: each player learns 5 words and a Christmas greeting in a foreign language
picked at random for them. Pool: 16 languages in `LANGS`. Pick:
`languageFor(memberId, seasonYear)`, a stable hash with no stored state. The text
has `{kalba}`, `{kalbos}` and `{kalbą}`, filled by `taskFor()` wherever task text
is shown, and in the text copied into Gemini.

## Video and music: child accounts

A web search on 2026-12-04 (not Google's own help page, so unconfirmed): video
creation in the Gemini app needs a Google AI Pro or Ultra plan and is not available
to under-18 accounts; music creation is for adults and does not cover Lithuanian.
So day 13 asks for a 3-scene script first, the video is made on the player's account
or an adult's, and 3 pictures are accepted if neither works (a test pins it). The
song day uses no music generation.

## Open questions and not verified

- Days 1 to 4 are already open on 2026-12-04. Replacing the task of an open day
  affects anyone who has already handed in; the owner decides whether that matters.
- The video tool name and whether a child account has it; the 16 languages; photo
  editing of a drawing (day 11); the Kūčios recipe; Canvas building a flashcard app
  and a tic-tac-toe opponent that plays well. The family should try days 11, 13, 15,
  16, 18 and 19 once before they open.

# AI skills progression - design

Date: 2026-12-04
Status: draft, waiting for owner review (#21)

## Problem

The owner wants participants to learn AI use broadly, not to circle around
Christmas. The 24 days should take players gradually through different areas of
AI use and towards harder work in unknown territory: a skill they do not have, a
language they do not know. Today almost every task has a Christmas subject, and
the middle of the month does not ask more of the player than the first days do.

## Decisions taken by the owner

- Christmas and the elves stay (2026-12-04): the elf story lines, the torn letter
  (R-21) and the Kūčios finale remain the frame of the calendar.
- The skill is the point of each day. Christmas is the setting where it fits,
  never the reason for a task.

## Assumptions to confirm (not yet rulings)

1. Difficulty rises inside R-19, not against it: one task per day for everyone
   (6 to 71), the core step stays doable by a beginner with help, the bonus is
   the stretch. What grows through the month is how much the player must do
   alone: check Gemini, work out what to ask, deal with something new.
2. "Unknown territory" is chosen by the player, so one task fits every age. A
   6-year-old picks 3 words of Italian with a parent, an adult picks Japanese
   greetings, both do the same task.
3. "Unknown language" means a foreign language the family does not speak. A
   programming language is covered by the Canvas days (12, 18), not by a
   separate task.

## Difficulty ladder

Each day has a level 1 to 5 (how much the player does alone):

| Level | The player ... |
| --- | --- |
| 1 | follows Gemini and says what they thought |
| 2 | directs Gemini with a precise request |
| 3 | checks what Gemini says against another source |
| 4 | works in something new to them, with checks built in |
| 5 | combines earlier skills, finishes and presents |

Four phases of the month:

| Phase | Days | Theme | Levels |
| --- | --- | --- | --- |
| A | 1 to 6 | Ask and direct: chat, precise prompts, writing from own words, images, a game | 1 to 2 |
| B | 7 to 12 | Everyday use and checking: planning, photos, safety, a first Canvas build | 2 to 3 |
| C | 13 to 19 | Unknown territory: language, a new skill, long texts, data, research | 3 to 4 |
| D | 20 to 24 | Combine and ship: team day, plan, polish, premiere | 4 to 5 |

## Areas of AI use covered (each at least once)

Conversation, prompt precision, writing from own material, images, fact-checking,
games and voice, planning with constraints, photo understanding, safety and
scams, building in Canvas, a foreign language, learning a skill from nothing,
long text, data and charts, deep research with sources, improving a build,
working as a team, presenting.

## What does not change

- Day 6 "Taip ar ne" and day 10 "Šeimos kahoot" (R-20), the team day (20, R-22)
  and the double-points finale (24). The flags live on the day in `content.ts`.
- The torn letter and its 24 pieces (R-21): the story lines keep their frame,
  only the lines of replaced days change.
- Task rules 1 to 6 of `2026-12-03-tasks-for-all-ages-design.md`: share link
  plus a sentence, no personal data, tasks speak of Gemini and not of the elf,
  Lithuanian menu names checked.
- Scoring criteria, the database and every screen.

## The 24 days

K = keep text, R = raise difficulty (core or bonus rewritten, same idea),
N = new task replacing the old one.

| Day | Title | Area | Level | Change |
| --- | --- | --- | --- | --- |
| 1 | Labas, Gemini | conversation | 1 | K |
| 2 | Tikslus prašymas | prompt precision | 1 | K |
| 3 | Šeimos Kalėdų istorija | writing from own words | 1 | K (done, #20) |
| 4 | Faktų detektyvas | fact-checking | 2 | K |
| 5 | Neegzistuojantis žvėris | images | 2 | K |
| 6 | Taip ar ne | game, voice | 2 | K (R-20) |
| 7 | Šventinė vakarienė | planning with limits | 2 | K |
| 8 | Gyvas atvirukas | first Canvas build | 3 | K |
| 9 | Ką mato Gemini? | photo understanding | 3 | K |
| 10 | Šeimos kahoot | Canvas, game design | 3 | K (R-20) |
| 11 | Sukčių žinutė | safety, scams | 3 | K |
| 12 | Pagauk snaigę | Canvas, game logic | 3 | K |
| 13 | Nežinoma kalba | tutor, foreign language | 3 | N (replaces Gemini mokytojas) |
| 14 | Stalo žaidimas | design, screen-free rest | 3 | K |
| 15 | Komiksas | image consistency, story | 3 | K |
| 16 | Išmok nuo nulio | learning a skill from nothing | 4 | N (replaces Kalėdinis pianinas) |
| 17 | Paaiškink paprastai | long text, summary | 3 | R (bonus: check the summary against the text) |
| 18 | Pakeisk savo žaidimą | improving a build | 4 | K |
| 19 | Skaičiai pasakoja | data and charts | 4 | N (replaces Kūčių burtai) |
| 20 | Komandos diena | team build | 4 | K (R-22) |
| 21 | Dovanų tyrėjas | deep research, sources | 4 | R (core: name the source of each suggestion) |
| 22 | Didžiojo projekto planas | planning a project | 4 | K |
| 23 | Gamyba ir šlifavimas | polish, testing | 5 | K |
| 24 | Kūčių premjera | present | 5 | K (double points) |

Three tasks go: "Gemini mokytojas" (the tutor idea moves into days 13 and 16,
where it has something to teach), "Kalėdinis pianinas" and "Kūčių burtai" (two
more Canvas toys when the month already has several builds). Question 2 below:
Kūčių burtai is a Christmas tradition, so it may be worth keeping.

### Drafts of the three new days (Lithuanian, for review)

Not yet in `content.ts`. Elf line = the day's story line; the number in brackets
is the speaking elf (0 AIstė, 1 AIdas, 2 AIvaras, 3 AIrida).

#### 13. Nežinoma kalba (pok, 35 min)
- k: Pasirink kalbą, kurios niekas jūsų šeimoje nemoka (pavyzdžiui, italų, japonų ar suahilių). Su Gemini išmok 5 žodžius ir kalėdinį sveikinimą, o Gemini tegul paklausinėja, kol įsimeni. Vakare pasveikink šeimą ta kalba.
- r: 5 žodžiai ir sveikinimas su tarimu tavo žodžiais, nuoroda į pokalbį ir kaip šeima sureagavo.
- b: Išmoksti 10 žodžių ir sudedi iš jų trumpą pokalbį su Gemini. Vieną žodį patikrini kitame šaltinyje.
- p: Nemoku italų kalbos. Išmokyk mane 5 paprastų žodžių ir sveikinimo „Linksmų Kalėdų“. Po vieną žodį, parašyk tarimą lietuviškomis raidėmis, o tada patikrink, ar prisimenu.
- Elf line [1]: Nuobodis supainiojo pasaulio kalbas, ir seneliai iš tolimų šalių nebesupranta mūsų. Išmok sveikinimą kalba, kurios nemoki!

#### 16. Išmok nuo nulio (kas, 45 min)
- k: Pasirink dalyką, kurio dar nemoki: kortų triuką, popierinę gervę (origami), šachmatų pagrindus ar kitą mažą įgūdį. Paprašyk Gemini 20 minučių mokymosi plano ir mokykis žingsnis po žingsnio. Po kiekvieno žingsnio pasakyk, kas pavyko.
- r: Plano žingsniai, kuriuos padarei, ir šeimai parodytas rezultatas (triukas, gervė ar pirmas gudrus ėjimas).
- b: Gemini užduoda kontrolinių klausimų arba duoda antrą, sunkesnį lygį, ir tu jį įveiki.
- p: Noriu išmokti sulankstyti popierinę gervę (origami), bet nieko apie tai nežinau. Sudaryk 20 minučių planą po vieną žingsnį. Prieš kitą žingsnį paklausk, ar pavyko.
- Elf line [0]: Nuobodis tvirtina, kad mokytis per vėlu. Išmok nuo nulio kažką naujo ir įrodyk priešingai!

#### 19. Skaičiai pasakoja (kas, 40 min)
- k: Paklausk bent 5 žmonių, kuris Kalėdų patiekalas ar tradicija jiems svarbiausia (vardų nerašyk). Gemini padarys iš atsakymų lentelę ir diagramą. Tu patikrink skaičius ir parašyk 3 išvadas.
- r: Lentelė su atsakymais, diagrama ir 3 tavo išvados.
- b: Gemini suranda kažką netikėto duomenyse arba suklysta skaičiuodamas, o tu tai pastebi.
- p: Štai 8 žmonių atsakymai apie mėgstamiausią Kalėdų patiekalą: (čia įrašyk atsakymus be vardų). Sudaryk lentelę, suskaičiuok kiekvieno patiekalo balsus ir nupiešk stulpelinę diagramą.
- Elf line [3]: Nuobodis tvirtina, kad niekas nebežino, ką šeima mėgsta labiausiai. Paklausk ir suskaičiuok!

## Order of work (plan after approval)

1. Record the confirmed rulings in `docs/owner-rulings.md` (R-26).
2. Rewrite days 13, 16, 19 and raise days 17 and 21 in `content.ts`, change the
   five story lines, the titles in `content.test.ts` and the task spec.
3. Check the Gemini menu names the new days rely on (tutor-style chat, charts in
   chat) on a real family account, as for #15.
4. `pnpm test`, build, e2e, push to `main`, close #21.

## Questions for the owner

1. Is the assumption right that difficulty rises inside R-19 (one task for all,
   harder core steps later, the bonus as the stretch), or do you want two levels
   per day?
2. Drop "Kalėdinis pianinas" and "Kūčių burtai" for the new tasks, or keep Kūčių
   burtai (a Christmas tradition) and drop something else?
3. Is "unknown language" a foreign language (as drafted), or also a programming
   language?

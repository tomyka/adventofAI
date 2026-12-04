# Daily tasks for all ages - design

Date: 2026-12-03
Status: draft, waiting for owner review

Superseded in part by `2026-12-04-ai-skills-progression-design.md` (#21): days 13 to 19
were reordered and replaced there, and days 5, 6, 12, 16 and 21 changed. The task text
in `src/lib/content.ts` is the source of truth.

## Problem

The 24 tasks in `src/lib/content.ts` were written for children 11-14 and for the
removed website elf. Since R-6 all work happens in the Gemini app, and the
players now range from 6 (with a parent, R-11) to 71 (see `docs/personas/`).
Adults are beginners too. Several tasks still point to things that no longer
exist ("Pateik dešinėje" with an elf on the page, editing Canvas code by hand,
a second AI site, parents secretly breaking code) or are too hard for a
beginner (3-level platformer).

## Scope

Part A (this spec): task content, story lines per day, Gemini instructions,
scoring criterion wording, rules and panel wording. Content only: no database,
no new screens.

Part B (separate spec, next): torn letter puzzle. The admin writes a secret
letter to Santa in Admin; each scored day the server reveals one jigsaw piece of
it; the letter replaces the straw garden as the progress picture. Chosen by the
owner on 2026-12-03: admin-written text, paper letter torn into 24 jigsaw pieces
(4x6). Story lines are rewritten for the letter in part B; part A keeps the
current Dream Loom frame so the story page stays consistent until then.

## Principles

1. One task for everyone, 6 to 71. The core step is doable by a beginner (a
   6-year-old with a parent). The bonus (+2) is the stretch for confident
   players.
2. Plain voice. Tasks say "Gemini", not "elfas". Elves stay in the day's story
   line and as the persona Gemini greets with.
3. Every task ends in a Gemini share link plus one or two sentences. No hand
   editing of code, no other AI sites, no hidden sabotage by parents.
4. Mix: about a third creative, a third things built in Canvas, a third
   everyday use and safety. New category `kas` = "Kasdienybė".
5. Each Gemini feature appears at least once: chat, image, Canvas, photo upload,
   voice (Live, optional, phone), Deep Research, summarising a long text.
6. Never ask for personal data. Tasks that use real material (photo, letter,
   suspicious message) say to remove names, numbers, links and people first.

Gemini facts checked on 2026-12-03 (Gemini release notes, Google Help): Canvas,
image generation, Live voice and camera, Deep Research, file and photo upload
exist; under-13 use needs Family Link. Not verified, to be checked in the
walkthrough on a real account: the Lithuanian UI names of the upload button
("+") and of Deep Research, and whether Live voice works in the desktop browser
(day 6 therefore does not depend on voice).

## Categories

`CATS` gains `kas: ['Kasdienybė', '#2fa39a']`. Existing keys stay.

## The 24 days

Fields as in `Task`: title `t`, category `c`, minutes `m`, task `k`, hand-in
`r`, bonus `b`, first message to Gemini `p`, plus `team` / `dbl` where noted.

### 1. Labas, Gemini (pok, 20 min)
- k: Užduok Gemini 5 klausimus apie tai, kaip Kalėdas švenčia kitose šalyse. Apie save asmeninės informacijos nerašyk.
- r: Nuoroda į pokalbį ir atsakymas, kuris tave labiausiai nustebino.
- b: Gemini vieną atsakymą paaiškina dviem būdais: šešiamečiui ir mokslininkui.
- p: Trumpai papasakok, kaip Kalėdas švenčia Japonijoje. Kuo tai skiriasi nuo Lietuvos?

### 2. Tikslus prašymas (pok, 25 min)
- k: Paprašyk eilėraščio apie sniegą du kartus. Pirmą kartą trumpai, vienu sakiniu. Antrą kartą tiksliai: kam jis skirtas, kiek eilučių, kokia nuotaika.
- r: Abu eilėraščiai ir vienas sakinys: kuris geresnis ir kodėl.
- b: Eilėraštyje yra tavo paties sugalvotas naujas žodis.
- p: Parašyk 8 eilučių linksmą eilėraštį apie snaigę, kuri nori tapti sniego seniu. Eilėraštis skirtas mano šeimai, eilutės turi rimuotis.

### 3. Šeimos Kalėdų istorija (kur, 30 min)
Replaces "Laiškas Kalėdų Seneliui" (#20): the owner saw no point in a wish letter
nobody reads. A story from a family member's memory is a keepsake, uses real
material (names removed, rule 6) and shows Gemini writing from the player's own
words without inventing.
- k: Paklausk kieno nors šeimoje, kaip vaikystėje švęsdavo Kalėdas, ir užsirašyk, ką papasakos. Gemini padės tai paversti trumpa istorija. Vardų ir adresų nerašyk: rašyk „senelis“, „teta“ ar „mama“.
- r: Trumpa istorija (5-8 sakiniai), nuoroda į pokalbį ir vienas sakinys: ką naujo sužinojai iš šeimos nario.
- b: Radai Gemini išsigalvotą detalę, kurios šeimos narys nepasakojo, ir ją ištaisei.
- p: Papasakosiu trumpą šeimos Kalėdų prisiminimą. Paversk jį 5-8 sakinių istorija. Nieko nepridėk nuo savęs, ko aš nepasakiau. Štai prisiminimas: (čia parašyk, ką papasakojo šeimos narys)

### 4. Faktų detektyvas (sau, 25 min)
- k: Užduok Gemini 5 klausimus apie Lietuvą ir patikrink atsakymus internete arba paklausk kito šeimos nario.
- r: Kiek atsakymų iš 5 buvo teisingi ir kur juos tikrinai.
- b: Radai Gemini klaidą: parodyk, kur jis suklydo.
- p: Kokia yra aukščiausia Lietuvos kalva ir koks jos aukštis?

### 5. Neegzistuojantis žvėris (kur, 30 min)
- k: Sugalvok naują kalėdinį žvėrį ir paprašyk Gemini jį nupiešti. Kaip jis atrodo, sugalvoji tu.
- r: Žvėries paveikslėlis, jo vardas ir supergalia.
- b: Tas pats žvėris nupieštas dviem skirtingais stiliais.
- p: Nupiešk mielą žvėrelį, kuris yra pusiau pingvinas, pusiau drakonas, su raudonu šaliku, snieguotame miške. Animacinio filmo stilius.

### 6. Taip ar ne (zai, 25 min)
- k: Sužaiskite „Taip ar ne“. Gemini sugalvoja kalėdinį daiktą, o tu užduodi tik tokius klausimus, į kuriuos galima atsakyti „taip“ arba „ne“, daugiausia 20. Tada apsikeiskite: sugalvoji tu, o spėja Gemini. Telefone galima žaisti balsu.
- r: Ką sugalvojo Gemini, per kiek klausimų atspėjai ir ar Gemini atspėjo tavo daiktą.
- b: Gemini neatspėjo tavo daikto per 20 klausimų.
- p: Žaiskime „Taip ar ne“. Sugalvok kalėdinį daiktą, bet nesakyk, koks jis. Aš klausiu, o tu atsakai tik „taip“ arba „ne“ ir skaičiuoji mano klausimus.

### 7. Šventinė vakarienė (kas, 30 min)
- k: Su Gemini suplanuok šventinę vakarienę savo šeimai: kiek bus žmonių, ką jie mėgsta ir ko nevalgo, kiek laiko turite gaminti. Gemini paruošia meniu ir pirkinių sąrašą.
- r: Meniu ir pirkinių sąrašas.
- b: Vieną tradiciją ar receptą patikrinai su vyresniu šeimos nariu.
- p: Padėk suplanuoti Kūčių vakarienę 5 žmonėms. Pirmiausia paklausk, ką mėgstame ir ko nevalgome, o tada pasiūlyk meniu ir pirkinių sąrašą.

### 8. Gyvas atvirukas (kod, 40 min)
- k: Sukurk judantį kalėdinį atviruką žmogui, kuriam nori jį nusiųsti. Gemini jį padaro Canvas lange.
- r: Atvirukas, kuriame krenta snaigės, o paspaudus eglutę užsidega lemputės ir pasirodo tavo palinkėjimas.
- b: Atvirukas rodo, kiek dienų liko iki Kūčių.
- p: Sukurk Canvas lange kalėdinį atviruką: tamsiai mėlynas dangus, krentančios snaigės, žalia eglutė. Paspaudus eglutę, užsidega spalvotos lemputės ir pasirodo užrašas „Linksmų Kalėdų, seneliai!“

### 9. Ką mato Gemini? (kas, 25 min)
- k: Nufotografuok kalėdinį žaisliuką, augalą ar šaldytuvo lentyną ir įkelk nuotrauką į Gemini (mygtukas „+“). Nuotraukoje neturi būti žmonių ir dokumentų. Paklausk, kas joje yra ir ką iš to galima padaryti ar pagaminti.
- r: Ką Gemini atpažino, ką pasiūlė ir ar jis buvo teisus.
- b: Radai, kur Gemini suklydo arba ko nepastebėjo.
- p: Kas yra šioje nuotraukoje? Ką iš to galima pagaminti ar sukurti per pusvalandį?

### 10. Šeimos kahoot (zai, 45 min)
- k: Sukurk viktoriną kaip Kahoot, kurią šeima žaidžia prie vieno ekrano: didelės spalvotos atsakymų plytelės, laikmatis, už greitesnį teisingą atsakymą daugiau taškų, gale taškų lentelė. Bent 5 klausimus iš 10 sugalvok pats.
- r: Nuoroda į viktoriną ir kas laimėjo, kai žaidėte namie.
- b: Viktorinoje yra garsai ir nugalėtojo animacija.
- p: Sukurk Canvas lange viktoriną kaip Kahoot 2 žaidėjams prie vienos klaviatūros. Pirmas žaidėjas atsako klavišais 1, 2, 3, 4, antras klavišais 7, 8, 9, 0. Keturios spalvotos atsakymų plytelės, 15 sekundžių laikmatis, už greitesnį teisingą atsakymą daugiau taškų, gale taškų lentelė. 10 klausimų apie Kalėdas, 5 iš jų pateiksiu aš.

### 11. Sukčių žinutė (sau, 25 min)
- k: Paklausk Gemini, kaip atpažinti sukčių žinutę ar laišką (pavyzdžiui, „laimėjai prizą“ ar „siuntinys sulaikytas“). Tada su Gemini sukurk vieną netikrą sukčių žinutę ir parodyk šeimai: ar jie atpažins?
- r: 3 sukčių žinutės požymiai tavo žodžiais ir ar šeima atpažino tavo netikrą žinutę.
- b: Su Gemini patikrinai tikrą įtartiną žinutę, prieš tai ištrynęs vardus, numerius ir nuorodas.
- p: Kaip atpažinti sukčių žinutę ar laišką? Duok 3 svarbiausius požymius ir vieną pavyzdį apie „sulaikytą siuntinį“.

### 12. Pagauk snaigę (zai, 40 min)
- k: Sukurk žaidimą: iš dangaus krenta snaigės, o tu jas gaudai krepšeliu.
- r: Žaidimas, kuriame krepšelį valdai rodyklėmis, skaičiuojami taškai ir žaidimas baigiasi.
- b: 3 gyvybės ir anglies gabaliukai, kurių negalima gaudyti.
- p: Sukurk Canvas lange žaidimą: iš viršaus krenta snaigės, apačioje krepšelis, valdomas rodyklėmis. Už kiekvieną pagautą snaigę +1 taškas. Po 60 sekundžių žaidimas baigiasi ir parodo taškus.

### 13. Gemini mokytojas (pok, 25 min)
- k: Paprašyk Gemini išmokyti tave ko nors naujo mažais žingsniais: kaip veikia ugnikalnis, kaip išsirinkti eglutę ar kaip veikia telefonas.
- r: Trumpa, 3 minučių pamoka šeimai apie tai, ką išmokai.
- b: Atsakei į Gemini 5 klausimų testą be klaidų.
- p: Būk mano mokytojas. Išmokyk mane, kaip veikia ugnikalniai. Aiškink mažais žingsniais ir po kiekvieno užduok man klausimą.

### 14. Stalo žaidimas (kur, 60 min)
- k: Su Gemini sugalvok kalėdinį stalo žaidimą su kauliuku ir pasidaryk jį ant popieriaus.
- r: Nupiešta lenta, figūrėlės ir 5 taisyklės. Vakare šeima sužaidžia.
- b: Gemini suranda spragą taisyklėse, o tu ją pataisai.
- p: Padėk sugalvoti kalėdinį stalo žaidimą 2-4 žaidėjams su kauliuku. Tema: elfai skuba pristatyti dovanas. Pasiūlyk 3 idėjas, aš išsirinksiu vieną.

### 15. Komiksas (kur, 40 min)
- k: Sukurk komiksą apie savo žvėrį iš 5 dienos: Gemini piešia, o istoriją sugalvoji tu.
- r: 4 paveikslėliai su tavo užrašais, kurie pasakoja istoriją.
- b: Žvėris visuose paveikslėliuose atrodo taip pat.
- p: Nupiešk komikso kadrą: pingvinas-drakonas su raudonu šaliku bando iškepti meduolius, bet netyčia juos sudegina savo ugnimi. Spalvotas komikso stilius, be teksto.

### 16. Kalėdinis pianinas (kod, 45 min)
- k: Sukurk pianiną, kuriuo galima groti kompiuterio klavišais.
- r: Pianinas ir kalėdinė daina, kurią sugrojai šeimai.
- b: Būgno ar kito instrumento garsas.
- p: Sukurk Canvas lange pianiną, kuriuo galima groti pele ir klavišais A, S, D, F, G, H, J. Kiekvienas klavišas skamba kita nata ir paspaudus užsidega.

### 17. Paaiškink paprastai (kas, 25 min)
- k: Įklijuok į Gemini ilgą tekstą: prietaiso instrukciją, straipsnį ar laišką iš įstaigos. Paprašyk sutrumpinti jį iki 3 sakinių ir paaiškinti, ką reikia daryti. Prieš tai ištrink vardus, numerius ir adresus.
- r: 3 sakinių santrauka ir ar ji teisinga (patikrink pats arba su šeima).
- b: Tas pats tekstas paaiškintas šešiamečiui.
- p: Sutrumpink šį tekstą iki 3 sakinių ir paprastais žodžiais paaiškink, ką man reikia daryti: (čia įklijuok tekstą)

### 18. Pakeisk pats (kod, 30 min)
- k: Atsidaryk savo snaigių žaidimą iš 12 dienos (arba sukurk naują) ir paprašyk Gemini jį pakeisti 3 būdais, kuriuos sugalvoji tu: kita spalva, greitis, naujas užrašas ar garsas.
- r: Žaidimas su 3 tavo sugalvotais pakeitimais ir jų sąrašas.
- b: Gemini parodo kodo eilutę, kuri atsakinga už vieną pakeitimą, o tu paaiškini ją šeimai.
- p: Štai mano snaigių žaidimas. Noriu 3 pakeitimų: (čia parašyk savo). Padaryk juos ir trumpai pasakyk, kur kode kas pasikeitė.

### 19. Kūčių burtai (kod, 35 min)
- k: Sukurk šiaudo traukimo burtus: paspaudi staltiesę ir ištrauki šiaudą su spėjimu.
- r: Programėlė su bent 10 tavo sugalvotų juokingų spėjimų.
- b: 20 spėjimų ir dar vieni burtai.
- p: Sukurk Canvas lange programėlę su balta staltiese ir šiaudais. Paspaudus vienas šiaudas ištraukiamas su animacija. Ilgas šiaudas reiškia „Ilgas ir laimingas gyvenimas!“, trumpas - juokingą spėjimą.

### 20. Komandos diena (kom, 60 min, team)
- k: Visi kartu sukurkite vieną žaidimą: du elfai varžosi, kuris per 60 sekundžių surinks daugiau dovanų.
- r: Žaidimas dviem žaidėjams prie vienos klaviatūros. Kiekvienas pateikia, ką padarė pats.
- b: Jūsų studijos pavadinimas ir logotipas.
- p: Kuriame žaidimą kartu. Du elfai varžosi, kuris per 60 sekundžių surinks daugiau dovanų. Vienas valdomas klavišais W, A, S, D, kitas rodyklėmis.

### 21. Dovanų tyrėjas (kas, 40 min)
- k: Gemini įjunk „Deep Research“ ir paprašyk surasti dovaną ar žiemos išvyką šeimai pagal jūsų biudžetą. Kol Gemini ieško, pagalvok, kas tau svarbiausia.
- r: 3 pasiūlymai su priežastimis ir kurį rinktumeisi tu.
- b: Vieną faktą (kainą ar darbo laiką) patikrinai pats.
- p: Surask 3 žiemos išvykų idėjas Lietuvoje šeimai su vaikais, iki 100 eurų visiems. Kiekvienai nurodyk kainą, kelionės laiką iš Vilniaus ir kodėl verta.

### 22. Didžiojo projekto planas (kom, 40 min)
- k: Išsirink, ką kursi paskutinėmis dienomis (žaidimą, atviruką, viktoriną ar ką kita), ir su Gemini sudaryk planą.
- r: Popieriuje nupieštas vaizdas ir 5 žingsnių planas. Pirmi 2 žingsniai jau padaryti.
- b: Gemini įvertina planą, o tu jį pagerini.
- p: Noriu sukurti žaidimą, kuriame katinas gaudo pelę sniege. Padėk man suskaidyti darbą į 5 mažus žingsnius nuo lengviausio iki sunkiausio.

### 23. Gamyba ir šlifavimas (kod, 60 min)
- k: Užbaik savo projektą ir duok jį išbandyti 2 žmonėms.
- r: Baigtas projektas ir 2 dalykai, kuriuos pataisei po bandymo.
- b: Skiltis „Apie“, kur parašyta, kuo padėjo Gemini.
- p: Štai mano projektas. Būk griežtas, bet draugiškas bandytojas: kas gali būti neaišku naujam žmogui? Pasiūlyk 3 patobulinimus.

### 24. Kūčių premjera (kom, 30 min, dbl)
- k: Prieš Kūčių vakarienę parodyk savo projektą šeimai. Šios dienos taškai dvigubi!
- r: 3 minučių pristatymas: ką sukūrei, kas buvo sunkiausia, ko išmokai.
- b: Atsakai į 3 šeimos klausimus.
- p: Padėk man pasiruošti 3 minučių pristatymą apie mano projektą. Užduok man 5 klausimus, kuriuos gali užduoti šeima.

Dropped from the old set: Pasirink savo nuotykį, Dovanų ruletė, Kūčių stalas
game, Klaidų medžioklė, Didysis platformų žaidimas, AI mūšis (Kimi).

## Story lines per day (`ST`, current Dream Loom frame)

Speaker index: 0 AIstė, 1 AIdas, 2 AIvaras, 3 AIrida. Unchanged lines are
marked "same" (the old line moves with its task).

1. [1] Pirmas šiaudelis paslėptas pokalbyje. Paklausk Gemini apie Kalėdas pasaulyje. Jis žino daug, bet ne visada teisingai.
2. [1] same (Burtažodžių mokykla line).
3. [2] Nuobodis tvirtina, kad niekas nebeprisimena senųjų Kalėdų. Paklausk kieno nors šeimoje ir užrašyk jų istoriją!
4. [2] same (melagingų faktų rūkas).
5. [2] Dirbtuvėms reikia sargo-žvėrelio, kuris atbaidytų Nuobodį. Sugalvok jį, o Gemini nupieš.
6. [3] Nuobodis pavogė visus kelionės žaidimus. Sugrąžinkime „Taip ar ne“!
7. [0] Dirbtuvių virėjas susirgo. Suplanuok šventinę vakarienę, kad niekas neliktų alkanas.
8. [1] same (Kalėdų paštas, gyvas atvirukas).
9. [2] Nuobodis paslėpė daiktus po pilku rūku. Parodyk Gemini nuotrauką: ar jis atpažins, kas joje?
10. [3] Nuobodis tvirtina, kad šeimos viktorinos nuobodžios. Įrodykime priešingai!
11. [1] Nuobodis siuntinėja netikrus laiškus. Išmok juos atpažinti ir apsaugok šeimą.
12. [3] same (stebuklingos snaigės).
13. [1] same (Aš moku mokyti!).
14. [2] same (ekranai ilsisi).
15. [2] same (sargas-žvėrelis tapo didvyriu).
16. [3] same (staklės sukasi tik skambant muzikai).
17. [0] Nuobodis prirašė ilgų ir painių raštų. Paversk juos trumpais ir aiškiais.
18. [0] Šiandien meistras esi tu: pasakyk Gemini, ką pakeisti tavo žaidime.
19. [1] same (senoviniai Kūčių burtai).
20. [2] same (kartu nenugalimi).
21. [0] Prieš šventes visi ieško dovanų. Pasiųsk Gemini į didelę paiešką ir išsirink geriausią.
22. [1] same.
23. [3] same.
24. [2] same.

## Other copy

- `CR[2]`: "Kaip kalbėjosi su elfu" becomes "Kaip kalbėjosi su Gemini".
- `gemText` (Gem instructions): replace "tinkamai vaikams" with: dalyviai yra
  įvairaus amžiaus, nuo vaikų iki senelių, dauguma AI naudoja pirmą kartą;
  kalbėk be slengo, angliškų žodžių ir neaiškių terminų, o jei terminas
  būtinas, paaiškink jį vienu sakiniu. The rest stays (do not do the task for
  the player, Canvas for pages, remind to share once).
- `dayText`: "Bonusas" becomes "Premija" to match the day card.
- `GeminiPanel`: "kalbėkis su elfu" becomes "kalbėkis su Gemini".
- Rules page: "paklausiu suaugusiųjų" becomes "paklausiu kito šeimos nario";
  "Keista? Rodau tėvams" becomes "Keista? Sustoju ir parodau kitam šeimos
  nariui" (a child still shows a parent, an adult shows someone else). Season
  prize boxes are owner rules and stay as they are.
- Any other remaining "elf" wording on screens that describes the removed
  website elf is found with a search and changed to Gemini; elf story
  characters stay.
- Comment at the top of `content.ts` no longer says "ported verbatim".
- Default treat list: unchanged (admin edits it).

## Testing

- Typecheck, lint, unit tests and the e2e role walkthrough (`e2e/run.sh`), full
  output read, no `tail`.
- A unit test that every day has all required fields, a valid category and
  that day 20 is `team` and day 24 is `dbl` (scoring depends on them).
- Persona agents persona-6yo, persona-11yo and persona-senior read days 1, 6,
  10 and 17 on the persona stack and report whether the core step is clear
  without help. Wording fixes go back into this spec.
- Owner check on a real Gemini account for the unverified UI names (upload
  "+", Deep Research) before day 9 and day 21 open.

# Owner rulings

What the owner decided. Do not reopen a ruling without the owner. New rulings
are appended with the date.

| ID | Date | Ruling |
| --- | --- | --- |
| R-1 | 2026-12-03 | The calendar is a normal Vercel project with Supabase, not a single static file. The old page (`legacy/index.html`, GitHub Pages) and the Claude artifact are retired once `main` holds the new app. |
| R-2 | 2026-12-03 | Sign-in is Google only. Only emails the admin added can take part; anybody else sees a "not added yet" page. |
| R-3 | 2026-12-03 | Admin is a separate route (`/admin`) that participants cannot open. All configuration lives there. There is no "Tėvams" section. |
| R-4 | 2026-12-03 | A participant can hand in, edit and see only their own work until the day is scored; then everyone's work is visible. |
| R-5 | 2026-12-03 | Only the day's winner (or an admin) spins the treat wheel; the server picks the treat; one treat per winner per day. |
| R-6 | 2026-12-03 | Gemini only: all work happens in the Gemini app with the family Google AI plan. No AI API in the web app (the Vercel AI Gateway needs a card on file). The removed website elf is in commit `3bec0b5`. |
| R-7 | 2026-12-03 | The calendar is used mainly on a desktop; the phone is secondary. |
| R-8 | 2026-12-03 | Fewer, simpler features over options. A screen must be clear to an 11-year-old without help. |
| R-9 | 2026-12-03 | First admin: the owner's Google account. Others are added in Admin. |
| R-10 | 2026-12-03 | The repo is public: personas are fictional, and no real family names or emails go into code, seeds, tests, docs or issues. Real names stay only in the production database. |
| R-11 | 2026-12-03 | A child too young for their own Gemini access does the task with a parent, who does the Gemini part on their own account and types the hand-in. |
| R-12 | 2026-12-03 | Project setup and rules follow `tomyka/mychess` (#1): GitHub issues for every substantive request, epics with sub-issues, mychess-style labels, agent hooks, CI on every push, vendored `retro` and `writing-for-agents`. Scope: the process plus a light gate (format, typecheck, lint, unit tests, build, pgTAP, secret scan); no coverage thresholds, CRAP, knip, dependency-cruiser, mutation testing or unattended backlog runs. |
| R-13 | 2026-12-03 | Trunk-based: `vercel` is merged into `main`, work lands on `main`, and Vercel deploys `main` to production. GitHub Pages and the legacy page are retired (R-1). |
| R-14 | 2026-12-03 | Re-scoring a day after its treat was spun is allowed (points and winner change), but every treat already given stays with whoever got it and nobody spins again for that day: a day never gives out more treats than its first spins (#3, #4). |
| R-15 | 2026-12-03 | An admin who also plays keeps seeing everyone's work on the day page (needed for scoring); the page tells her that only she sees it because she is admin. Fairness is on the honour system (#3, #5). |
| R-16 | 2026-12-03 | A hand-in shows its first hand-in time; an edit adds "pataisyta <date>" and never moves the hand-in time (#3, #6). |
| R-17 | 2026-12-03 | The admin may publish a day's winner at any time, after a confirmation that names who has not handed in yet and says they can no longer hand in once it is published (#3, #5). |
| R-18 | 2026-12-03 | A member added mid-season can still hand in every unscored day; on days scored before she was added she is shown as "prisijungė vėliau", not as 0 points or "Dar nepateikė" (#3, #6). |
| R-19 | 2026-12-03 | One task per day for everyone, 6 to 71; adults are beginners too. The core step is doable by a beginner (a young child with a parent), the bonus is the stretch. Mix of creative days, things built in Canvas, and everyday use and safety. Tasks talk about Gemini; the elves stay as story characters (spec `2026-12-03-tasks-for-all-ages-design.md`). |
| R-20 | 2026-12-03 | The task set includes a "Taip ar ne" guessing game with Gemini (day 6) and a Kahoot-style family quiz built in Canvas (day 10). |
| R-21 | 2026-12-03 | The progress picture is a torn letter to Santa, not the straw garden: the admin writes a secret letter, it is torn into 24 jigsaw pieces (4x6), and each scored day brings one piece back in a scattered order for the family to guess. Participants never see a piece before it comes back; editing the letter keeps the order (#14). |
| R-22 | 2026-12-03 | On the team day everyone who handed in is a winner and each of them spins the treat wheel once (#16). |
| R-23 | 2026-12-03 | Accepted: after "Atsijungti" a copied session token keeps working until it expires (about an hour, Supabase default). Sign-out clears the browser, so the next person at the computer does not land in the account (#10). |
| R-24 | 2026-12-03 | The family reward for many tasks counts per child: every child must hand in at least 20 tasks (rules page, #7). |
| R-25 | 2026-12-03 | An admin can read the task of a day that has not opened yet (the page says only admins see it); nobody can hand in before the day opens, and participants still see only the locked message (#18). |
| R-26 | 2026-12-04 | The 24 days teach AI use broadly and get harder through the month inside R-19 (one task per day for everyone, a beginner can do the core step, the bonus is the stretch). The elves, story and Kūčios finale stay. Saturdays and Sundays carry the longest, most demanding tasks (#21). |
| R-27 | 2026-12-04 | On the language day (15) each player gets one foreign language at random, fixed for them, shown in their task and in the text copied to Gemini. Day 18 is a new Kūčios-compatible (meatless) recipe, replacing the Kūčių burtai game (#21). |
| R-28 | 2026-12-04 | The days follow weekly themes: week 1 (1 to 6) interaction with Gemini and security, with the poem on Saturday 5 and the song on Sunday 6; week 2 (7 to 13) images, drawing and everything visual, with a game on Saturday 12 and a video on Sunday 13; week 3 (14 to 20) recipes, Kūčios items and learning a skill; week 4 (21 to 24) research, plan, polish, premiere. This moves the two games of R-20: "Taip ar ne" is day 2 and the quiz day 12. The video day must work without a video because child accounts may not have the tool (#22). Superseded by R-30. |
| R-29 | 2026-12-04 | The "Taip ar ne" game is dropped for now: playing it against Gemini has no point. Possibly later as a task to create the game. Day 2 is "Pataisyk atsakymą". This replaces the "Taip ar ne" part of R-20 and of R-28 (#22). |
| R-30 | 2026-12-04 | The weeks have these themes: week 1 (1 to 6) techniques and lessons for working with AI effectively, with the poem on Saturday 5 and the song on Sunday 6; week 2 (7 to 13) creativity across text, images, music, a game on Saturday 12 and a video on Sunday 13; week 3 (14 to 20) putting learned skills together into bigger things such as logic games (tic-tac-toe) and tools, with the team day on Sunday 20; week 4 (21 to 24) research, plan, polish, premiere. Replaces R-28 (#25). |
| R-31 | 2026-12-04 | The players have almost never used AI and do not know what it can do or how to use it. So day 1 shows what Gemini can and cannot do, every technique comes with a fill-in example, each new tool is explained where it first appears, and difficulty rises slowly. Communication is taught as four request steps from day 2 (who I am, who Gemini is, what I want, how the answer should look) and reused for safety, writing, recipes, research and plans (#25). |
| R-32 | 2026-12-04 | The light days of week 1 are merged: follow-up remarks and the four request steps are one day (day 2), and day 3 is a heavier technique day on the player's own text (a summary, a table, a simple explanation, then asking Gemini what it left out). Security stays its own day (4) (#26). |

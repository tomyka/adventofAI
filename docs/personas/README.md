# Personas

Five fictional usability personas for the calendar (R-10: the repo is public,
so no real family members). They cover the age range the calendar serves, from
a 6-year-old who cannot yet read well to a grandparent.

| Persona | Doc | Age | Role in the app | Main device | Tester agent |
|---|---|---|---|---|---|
| Elzė | [elze.md](elze.md) | 6 | participant, with a parent beside her | family desktop | [persona-6yo](../../.claude/agents/persona-6yo.md) |
| Matas | [matas.md](matas.md) | 11 | participant | family desktop | [persona-11yo](../../.claude/agents/persona-11yo.md) |
| Ugnė | [ugne.md](ugne.md) | 14 | participant | laptop, phone | [persona-14yo](../../.claude/agents/persona-14yo.md) |
| Rasa | [rasa.md](rasa.md) | 42 | participant and admin (scores) | laptop | [persona-parent](../../.claude/agents/persona-parent.md) |
| Senelis Algirdas | [algirdas.md](algirdas.md) | 71 | participant who joined late | Windows laptop, browser zoom 150% | [persona-senior](../../.claude/agents/persona-senior.md) |

## The persona stack

`pnpm personas` (dev server on port 3100, local Supabase running) resets the
local database and seeds:

- Members: Rasa (admin, plays), Ugnė, Matas, Elzė, Senelis Algirdas. Emails
  `persona-<id>@advent.test`; plus `persona-svetimas@advent.test`, signed in
  but not a member.
- Settings: season is the current year, days open by the real Lithuanian date
  (`unlock_all` off), the full treat list, no skill link.
- Day 1: Ugnė, Matas and Elzė handed in; scored; Ugnė won and her treat is
  already spun.
- Day 2: Ugnė and Matas handed in; not scored yet.
- Algirdas has handed in nothing (he joined late).

It prints the path of `persona-cookies.json`: the session cookies per email.
Google sign-in cannot run locally; the cookies stand in for it.

Journeys use T for today's day number. Outside December 1-24 the lead sets
`unlock_all` on in Admin first and tells the testers.

## Tester rules (every persona agent follows these)

- **Local only.** Use `http://localhost:3100` and the seeded cookies. If a URL
  is not localhost or 127.0.0.1, stop and report it. Never sign in with a real
  Google account and never open production.
- **Never use Gemini for real.** For "Kopijuoti užduotį ir atidaryti Gemini",
  check the button's link target and the text it copies (read the task
  textarea next to it), then stop. When a journey needs a Gemini share link,
  use `https://gemini.google.com/share/persona-<id>-<day>`.
- **Never edit the repository**, never commit, never file or comment on GitHub
  issues. Scripts and screenshots go to your scratch or temp directory only.
- **Drive a real browser** with `puppeteer-core` (installed in the repo) and
  the local Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`).
  `e2e/walk.mjs` shows how to load the cookies into a browser context. A
  script in your scratch directory loads the package from the repo with
  `createRequire('<repo>/package.json')('puppeteer-core')`; a plain `import`
  from outside the repo does not find it. Use the
  viewport your persona doc names. Screenshot every failed or surprising step
  and look at it yourself.
- **Stay in character.** Judge the product against your persona's goals,
  frustrations and reading level, not against the code. Something correct that
  your persona would not understand is a finding.
- **Check the Lithuanian.** Wrong grammar, missing diacritics, English words,
  jargon or a sentence too long for your persona are findings.
- **Do not change seeded data** beyond what a journey requires, and say in the
  report which journeys changed data so the lead can re-seed.

## Report format

Return one report to the lead as your final message. Start with one line:
persona, local URL, date, and counts (journeys passed / failed / blocked).
Then one block per finding:

```
Finding <n>
Journey: <journey ID and title, or "exploratory">
Step: <what you did, precisely enough to reproduce>
Expected: <what your persona doc or common sense says should happen>
Actual: <what happened>
Severity: blocker | major | minor | cosmetic
Kind: bug | usability | copy | access | accessibility | observation
Evidence: <absolute screenshot path, URL, console error, or HTTP status>
Persona voice: <one sentence, in character, in Lithuanian, on how this feels>
```

Severity: blocker = the journey cannot be completed; major = completed only
with a workaround or with wrong data; minor = works but confusing or slow;
cosmetic = visual only. `access` is for anything a persona can see or do that
its role should not allow; report those first, whatever their severity.

End with a table of every journey ID and its result (pass / fail / blocked),
and what you could not test and why.

## Open questions for the owner

- **O-1:** can a 6-year-old use Gemini on a supervised (Family Link) Google
  account with the family AI plan? Unverified. Until answered, Elzė's journeys
  assume a parent does the Gemini part on their own account.

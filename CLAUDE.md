# CLAUDE.md

AI advento kalendorius: a Lithuanian family advent calendar. 24 daily tasks
teach the family to create with AI; the work itself happens in the Gemini app
(family Google AI plan), and the calendar keeps hand-ins, parent scoring, the
treat wheel and the Kabantis sodas progress art. Desktop first, phone second.

@AGENTS.md

**Read first:** `docs/owner-rulings.md` (what the owner decided) and
`docs/agent-team.md` (roles, pipeline, working rules). Never invent a product
rule: if the rulings do not state it, ask the owner.

## Stack

- Next.js 16 App Router (`src/app`), React 19, TypeScript, plain CSS
  (`src/app/globals.css`), no Tailwind. Cache Components is off: every page
  depends on who is signed in.
- Supabase: Postgres with row level security, Google sign-in. Schema and
  policies in `supabase/migrations/`, role tests in `supabase/tests/database/`.
- Hosting: Vercel project `tomykas-projects/adventofai`, Supabase through the
  Vercel Marketplace (Frankfurt). Production: https://adventofai-kappa.vercel.app

## Code rules

- **Roles are enforced twice.** Every server action checks the caller
  (`member()` / `admin()` in `src/app/actions.ts`), and the database enforces
  the same rule with RLS. A new table gets RLS and a pgTAP test for every role
  (participant, other participant, stranger, anonymous, admin) before any UI.
- **Identity is the verified Google email** in the Supabase JWT, matched to a
  `members` row the admin added. Never trust a member id sent by the client.
- **Game rules live in `src/lib/game.ts`** (pure functions: open days, score,
  winners, treats left). Pages and actions call them; they do not re-derive.
  Rules that must hold against a malicious client (the treat pick, who may
  spin) live in SQL functions.
- **All user-facing text is Lithuanian**, correct and simple enough for an
  11-year-old. Kid-facing text never points to Admin.
- **Parse at the edges:** every action input goes through zod.
- Times are stored in UTC and shown in Europe/Vilnius; a day opens at local
  midnight (`dayOpen`).
- **Migrations:** add a new file; never edit a migration that has reached
  production.
- No real family data in tests, seeds, issues or logs. The repo is public:
  use the persona seeds (`docs/personas/`).
- No emojis anywhere. No em or en dashes; use a plain hyphen.

## Checks

Run before every commit, chained with `&&`, never piped:

```sh
npx tsc --noEmit -p . && pnpm lint && pnpm build && supabase test db
```

With the dev server on port 3100 (`pnpm dev --port 3100`) and local Supabase
running, `pnpm e2e` resets the local database, runs the pgTAP role tests and
the browser role walkthrough (stranger, two kids, admin). `pnpm personas`
seeds the persona stack for the persona testers.

## Deploy

Production deploys come from `vercel deploy --prod` in this folder until
`main` holds the Next.js app. A migration goes to production with
`supabase db push --db-url <POSTGRES_URL_NON_POOLING>` before the deploy that
needs it. Cloud changes, secrets and anything that costs money wait for the
owner's yes.

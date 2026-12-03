# CLAUDE.md

AI advento kalendorius: a Lithuanian family advent calendar. 24 daily tasks
teach the family to create with AI; the work itself happens in the Gemini app
(family Google AI plan), and the calendar keeps hand-ins, parent scoring, the
treat wheel and the torn letter puzzle (a secret letter to Santa, one piece back
per scored day). Desktop first, phone second.

@AGENTS.md

**Read first:** `docs/owner-rulings.md` (what the owner decided) and
`docs/agent-team.md` (roles, pipeline, working rules). Never invent a product
rule: if the rulings do not state it, ask the owner.

## Workflow

Copied from `tomyka/mychess` (R-12).

- Every substantive request becomes a GitHub issue in `tomyka/adventofAI`,
  closed when its acceptance criteria are met (`docs/agents/issue-tracker.md`).
- `size/large` work goes brainstorm -> spec -> plan before code; specs and
  plans live in `docs/superpowers/{specs,plans}/`.
- Trunk-based (R-13): work lands on `main`; only the lead commits. Every push
  runs CI (`.github/workflows/ci.yml`); Vercel deploys `main` to production.
- Agent team: roles in `.claude/agents/`; pipeline, working rules and which
  team fits which change in `docs/agent-team.md`.
- At the end of a larger piece of work the lead runs `retro` (vendored skill).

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
pnpm format:check && npx tsc --noEmit -p . && pnpm lint && pnpm test && pnpm build && supabase test db
```

CI runs the same checks plus a gitleaks secret scan of the whole history on
every push. Hooks in `.claude/settings.json` format and lint-fix every file an
agent edits, refuse shell splices into `src/`, `supabase/` and `e2e/`, and
protect the check configuration (`eslint.config.mjs`, `tsconfig.json`,
`.prettierrc.json`, `.prettierignore`, `.gitleaks.toml`, `scripts/hooks/`,
`.github/workflows/`, `.claude/settings.json`). If a check seems wrong, stop
and tell the owner; never edit its configuration.

With the dev server on port 3100 (`pnpm dev --port 3100`) and local Supabase
running, `pnpm e2e` resets the local database, runs the pgTAP role tests and
the browser role walkthrough (stranger, two kids, admin). `pnpm personas`
seeds the persona stack for the persona testers.

## Deploy

Vercel deploys every push to `main` to production through its Git
integration (R-13); `docs/deploy.md` is the runbook. Push to `main` only when
the checks above pass. A migration goes to production with
`supabase db push --db-url <POSTGRES_URL_NON_POOLING>` before the push that
needs it. Cloud changes, secrets and anything that costs money wait for the
owner's yes.

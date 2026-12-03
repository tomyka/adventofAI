# Agent team

How Claude Code builds the calendar with an agent team: one **lead** session
that talks to the owner, plus **teammates** with their own context, a shared
task list and messages to each other (Claude Code agent teams,
<https://code.claude.com/docs/en/agent-teams>). Modelled on `tomyka/mychess`,
scaled down to a small family app.

## Setup

- Agent teams are turned on per user, not in this repo: `~/.claude/settings.json`
  sets `"env": { "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1" }`.
- Roles live in `.claude/agents/`, one file each. A file's `tools` limit what
  that teammate can do. Every teammate also loads `CLAUDE.md`, and each role
  file points here, so the rules below are written once.

## Roles

| Role | Owns | Edits | Used for |
| --- | --- | --- | --- |
| lead (main session) | the plan, the task list, commits, GitHub issues, deploys | anything, but delegates | always |
| `architect` | `CLAUDE.md` rules, `docs/owner-rulings.md`, codebase health | nothing | every change |
| `db-dev` | `supabase/` (migrations, RLS, SQL functions, pgTAP tests) | that folder | any data or rule change |
| `web-dev` | `src/` (pages, components, server actions, `src/lib`) | that folder, except `globals.css` | every change with a screen |
| `ux-designer` | `src/app/globals.css`, `docs/design/`, visual sign-off, Lithuanian copy review | those | every visible change |
| `qa` | acceptance criteria, `e2e/`, persona seed data, persona journeys | `e2e/`, `docs/personas/` seed sections | every change |
| `security-reviewer` | sign-in, RLS, server actions, admin, secrets, iframe and link safety | nothing | anything touching roles, data or auth |
| `devops` | Vercel project, hosted Supabase, env vars, GitHub settings | config only; asks before any cloud change | deploys, migrations to production |

Persona testers (`.claude/agents/persona-*.md`) are not team members. The lead
runs them against the local persona stack before a release, and files their
findings as issues. See `docs/personas/README.md`.

## Which team for which change

Two to four teammates at a time; each one costs tokens.

| Change | Team |
| --- | --- |
| New rule or data (scoring, treats, members) | db-dev, web-dev, security-reviewer, qa |
| Screen or copy change | web-dev, ux-designer, qa |
| Sign-in, admin, access | db-dev, web-dev, security-reviewer, qa |
| Deploy, env, migration to production | devops, security-reviewer |
| Before a release | qa + persona testers, architect |

## Pipeline

1. **Issue.** Every substantive request is a GitHub issue in
   `tomyka/adventofAI` (`docs/agents/issue-tracker.md`), closed when its
   acceptance criteria are met with the commit range and the CI result.
   `size/large` goes through step 2; `size/small` starts at step 3.
2. **Large work** goes brainstorm with the owner (`superpowers:brainstorming`)
   -> spec (`docs/superpowers/specs/`) -> plan (`docs/superpowers/plans/`),
   each task naming its role. Security-sensitive tasks are marked `- SECURITY`,
   visible ones `- UX`.
3. **Each task goes:** developer (test first) -> `qa` -> `architect` ->
   `security-reviewer` if marked -> `ux-designer` if visible -> the lead commits.
4. **Before a release:** persona testers on the local persona stack; the
   lead files their findings as one epic with sub-issues (labels
   `persona/<id>` plus `area/*`), then the owner's yes, then the push to
   `main` deploys (R-13).
5. **At the end of a larger piece of work** the lead runs `retro` (vendored
   in `.agents/skills/`, pinned in `skills-lock.json`; `writing-for-agents`
   is for editing `CLAUDE.md`, role files and skills).

## Working rules

- **Only the lead commits, pushes and deploys.** A teammate reports the files
  it changed, the commands it ran and their results.
- **Each teammate stays in its own folders.** A change needed elsewhere goes
  to the owning teammate through the lead.
- **Rules are never invented.** A question `docs/owner-rulings.md` does not
  answer goes to the owner through the lead.
- **Every screen is checked per role** (participant, other participant,
  admin, stranger) and walked as an 11-year-old before it ships.
- **No real family data** reaches a teammate, a test or an issue (R-10).
- **The working tree and the index are shared**, with teammates and with
  other Claude sessions the owner runs in this folder. Teammates never run
  `git stash`, `git checkout -- <file>`, `git reset`, `git clean`, `git mv` or
  `git rm`; they move and delete files with plain `mv`/`rm`. The lead checks
  `git diff --cached --stat`, commits named paths only
  (`git commit -- <paths>`), and before a branch switch or merge asks the
  other sessions (`ListAgents`, `SendMessage`) or uses a separate
  `git worktree`.
- **One owner per shared file while teammates run in parallel.** The lead
  names, in each brief, which parts of a shared file (`globals.css`,
  `content.ts`, `actions.ts`) each teammate may touch; teammates re-read the
  file right before every edit.
- **Edit source with Edit and Write**, never with `sed -i`, redirects or
  splice scripts. The `no-shell-source-edits.mjs` hook enforces it for `src/`,
  `supabase/` and `e2e/`. Scratch files go in a subfolder named after the
  task.
- **A server action that changes what the header shows revalidates the
  layout**, as `run()` in `src/app/actions.ts` does.
- **Test accounts never pile up.** Whoever creates accounts while testing
  re-seeds (`pnpm personas` or `pnpm e2e`) before reporting.
- **The lead commits only on a check's exit code**, chained with `&&`, never
  piped (a pipe hides the exit code):
  `pnpm format:check && npx tsc --noEmit -p . && pnpm lint && pnpm test && pnpm build && supabase test db`.
- **Silence is not progress.** With every handoff the lead starts a
  background timer (about 20 minutes); when it fires it checks the teammate
  is alive (`ListAgents`) and restarts a stalled one with the same brief.
- **A decision sent while a teammate is mid-report can cross its report.**
  The lead restates the decision in one message and checks the next report
  against it.
- **Never skip, weaken or delete a failing test** to reach green; a failing
  test is the finding.
- **Product facts are checked, not remembered.** Gemini plans, age limits and
  UI labels change; verify with a search before writing them into copy or
  advice, and say what is unverified.
- **No command that can wait on stdin.** It hangs the teammate's shell.
- **Owner steps** (cloud resources, secrets, Google Cloud, anything costing
  money) come one instruction at a time and wait for the owner's yes.

## Starting and steering a team

- Ask the lead in plain words, naming the roles: "Start an agent team for #N
  with web-dev, ux-designer and qa."
- **Up/Down** picks a teammate, **Enter** opens its transcript, **Escape**
  interrupts, **x** stops it, **Ctrl+T** shows the task list.

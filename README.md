# AI advento kalendorius

A Lithuanian family advent calendar: 24 daily tasks that teach the family to
create with AI. The work happens in the Gemini app with the family Google AI
plan; the calendar keeps hand-ins, parent scoring, a treat wheel for each day's
winner and the Kabantis sodas, which grows with every scored day.

Production: https://adventofai-kappa.vercel.app (Google sign-in; only members
the admin added).

## Stack

Next.js 16 (App Router) on Vercel, Supabase (Postgres with row level security,
Google sign-in). See `CLAUDE.md` for the code rules and `docs/agent-team.md`
for how the agent team works on it.

## Run locally

```sh
pnpm install
supabase start          # local Postgres and auth on ports 553xx
cp .env.example .env.local   # then fill in the values `supabase status` prints
pnpm dev --port 3100
pnpm e2e                # role tests and browser walkthrough
pnpm personas           # seed the persona stack for persona testing
```

`legacy/index.html` is the original single-file version, kept for reference.

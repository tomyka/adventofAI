# Deploy runbook

Owned by `devops`. Every step that touches the cloud waits for the owner's yes.

## Where things are

| What | Where |
| --- | --- |
| App | Vercel project `tomykas-projects/adventofai`, production https://adventofai-kappa.vercel.app |
| Database and auth | Supabase project `adventofai` (Frankfurt), created through the Vercel Marketplace; env vars are on the Vercel project |
| Google sign-in | Google Cloud OAuth client (web). Redirect URI: `https://<supabase-ref>.supabase.co/auth/v1/callback`. Enabled in Supabase under Authentication > Sign In / Providers > Google |
| Allowed return URLs | Supabase Authentication > URL Configuration: the production URL and `http://localhost:3100/**` |

## Release

Vercel deploys every push to `main` to production through its Git integration;
other branches get preview deployments (R-13). CI (`.github/workflows/ci.yml`)
runs on every push but does not gate the Vercel deploy, so `main` is pushed
only after the checks pass locally.

1. Checks pass locally (`CLAUDE.md` > Checks), and `pnpm e2e`. A branch push
   first runs CI green before it reaches `main`.
2. New migrations go first:
   ```sh
   vercel env pull "$SCRATCH/prod.env" --environment production --yes
   set -a; . "$SCRATCH/prod.env"; set +a
   supabase db push --db-url "${POSTGRES_URL_NON_POOLING%%\?*}?sslmode=require"
   rm "$SCRATCH/prod.env"
   ```
3. Push to `main` (`GH_HOST=github.com git push origin main`); `vercel ls adventofai` shows the Production deployment Ready.
4. Smoke check: `/prisijungti` shows "Prisijungti su Google"; a signed-out `/` and `/admin` redirect to it (a streamed redirect: HTTP 200 with `NEXT_REDIRECT;replace;/prisijungti`).
5. Rollback: `vercel rollback` to the previous production deployment, then revert the commit on `main`.

## Adding the first admin to a new database

Insert the owner's Google email into `public.members` with `is_admin = true`
through the database URL above; everyone else is added in Admin.

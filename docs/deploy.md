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

1. Checks pass locally: `npx tsc --noEmit -p . && pnpm lint && pnpm build && supabase test db`, and `pnpm e2e`.
2. New migrations go first:
   ```sh
   vercel env pull "$SCRATCH/prod.env" --environment production --yes
   set -a; . "$SCRATCH/prod.env"; set +a
   supabase db push --db-url "${POSTGRES_URL_NON_POOLING%%\?*}?sslmode=require"
   rm "$SCRATCH/prod.env"
   ```
3. `vercel deploy --prod --yes`.
4. Smoke check: `/prisijungti` shows "Prisijungti su Google"; a signed-out `/` and `/admin` redirect to it.

## Adding the first admin to a new database

Insert the owner's Google email into `public.members` with `is_admin = true`
through the database URL above; everyone else is added in Admin.

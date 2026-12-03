#!/usr/bin/env bash
# Local persona stack for the persona testers: resets the local database, seeds the personas,
# prints where the session cookies are. `pnpm dev --port 3100` must be running.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT_DIR="${OUT_DIR:-$(mktemp -d)}"
supabase db reset >/dev/null
eval "$(supabase status -o env 2>/dev/null | grep -E '^(API_URL|SERVICE_ROLE_KEY|PUBLISHABLE_KEY)=')"
OUT="$OUT_DIR/persona-cookies.json" API_URL="$API_URL" SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" PK="$PUBLISHABLE_KEY" node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/seed-personas.mjs
echo "cookies: $OUT_DIR/persona-cookies.json"
echo "app: http://localhost:3100"

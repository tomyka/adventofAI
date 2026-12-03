#!/usr/bin/env bash
# Role walkthrough against the local stack: `pnpm dev --port 3100` must be running, local Supabase started.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT_DIR="${OUT_DIR:-$(mktemp -d)}"
supabase db reset >/dev/null
supabase test db
eval "$(supabase status -o env 2>/dev/null | grep -E '^(API_URL|SERVICE_ROLE_KEY|PUBLISHABLE_KEY)=')"
OUT="$OUT_DIR/cookies.json" API_URL="$API_URL" SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY" PK="$PUBLISHABLE_KEY" node e2e/seed.mjs
COOKIES="$OUT_DIR/cookies.json" OUT_DIR="$OUT_DIR" API_URL="$API_URL" PK="$PUBLISHABLE_KEY" node e2e/walk.mjs
echo "screenshots in $OUT_DIR"

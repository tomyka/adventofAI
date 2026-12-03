# Torn letter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the straw garden with a secret, admin-written letter to Santa revealed one jigsaw piece per scored day (#14).

**Architecture:** One new table with RLS decides what a participant may read; pure split/shuffle functions in `src/lib/letter.ts`; one admin server action; a `Letter` component on the home and story pages. Spec: `docs/superpowers/specs/2026-12-03-torn-letter-design.md`.

**Tech Stack:** Supabase Postgres + pgTAP, Next.js 16 server actions, zod, React 19, SVG, Node test runner.

---

### Task 1: Table and RLS, test first - db-dev - SECURITY

**Files:** Create `supabase/tests/database/letter.test.sql`, `supabase/migrations/20261204000000_letter.sql`

- [ ] Write the pgTAP test (spec "Testing"): fixtures admin, participant, stranger; 24 rows inserted as owner with ranks 1..24; participant sees 0 with no evaluations, 2 after 2 evaluations, and only ranks 1..2; participant insert and update refused (42501 / no rows changed); stranger and anon see 0; admin sees 24 and can update.
- [ ] `supabase test db` - Expected: FAIL (`relation public.letter_pieces does not exist`).
- [ ] Write the migration from the spec "Data" section plus `letter_revealed()` (security definer, `search_path = ''`, count of evaluations when `is_member()`, else 0) and policies `letter_read` (admin or rank <= letter_revealed()) and `letter_admin_write` (all, admin).
- [ ] `supabase db reset && supabase test db` - Expected: PASS.

### Task 2: Split, shuffle, reading line - web-dev

**Files:** Create `src/lib/letter.ts`, `src/lib/letter.test.ts`; modify `package.json` test script to `node --test src/lib/*.test.ts`

- [ ] Tests from spec "Testing / Unit", then implement `splitLetter`, `shuffleRanks`, `readingLine`, `LETTER_MAX = 480`, `PIECES = 24`.
- [ ] `pnpm test` - PASS.

### Task 3: Admin action and form - web-dev - SECURITY - UX

**Files:** Modify `src/app/actions.ts`, `src/app/admin/page.tsx`; create `src/components/admin/LetterForm.tsx`, `src/lib/letter-data.ts`

- [ ] `saveLetter(text)`: `admin()`, zod string max 480, `splitLetter` (error message in Lithuanian), `shuffleRanks(cryptoRandom)`, upsert 24 rows.
- [ ] `getLetter()` (server-only): rows visible to the caller, ordered by piece.
- [ ] LetterForm: textarea, counter `n / 480`, reshuffle warning when any piece is revealed, save button, `aria-live` message.

### Task 4: Letter picture, story copy - web-dev - UX

**Files:** Create `src/components/Letter.tsx`; modify `src/app/istorija/page.tsx`, `src/lib/content.ts` (ST lines), `CLAUDE.md` intro

- [ ] SVG jigsaw 4x6, revealed paper pieces with text, holes for missing, new-piece animation via `localStorage` `aiadv_letter`, reading line under it.
- [ ] Story page uses Letter and the new text.

### Task 5: Home page and straw garden removal - web-dev - UX

Waits for the welcome-page work (#11, #12) to be committed.

**Files:** Modify `src/app/page.tsx`, `src/app/globals.css` (above the welcome and snow blocks); delete `src/components/Sodas.tsx`, `src/lib/kab.ts`

- [ ] Home aside shows Letter; `.sodas`/`.sodbox` CSS replaced by letter CSS.
- [ ] e2e: admin saves a letter in `e2e/seed.mjs`; walk checks the participant's home shows as many text pieces as scored days.

### Task 6: Verify, review, commit

- [ ] `pnpm format:check && npx tsc --noEmit -p . && pnpm lint && pnpm test && pnpm build && supabase test db`, then `pnpm e2e`.
- [ ] security-reviewer and architect agents on the diff; fix findings.
- [ ] Commit named paths referencing #14; push and production migration only with the owner's yes.

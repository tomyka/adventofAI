# Daily tasks for all ages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 24 kid-and-elf tasks with the all-ages, Gemini-only tasks from `docs/superpowers/specs/2026-12-03-tasks-for-all-ages-design.md`.

**Architecture:** Content-only change. `src/lib/content.ts` holds the days (`D`), story lines (`ST`), categories (`CATS`) and criteria (`CR`); `src/lib/elf.ts` builds the Gemini texts; a few screens carry elf wording. The spec is the source of truth for every Lithuanian string: copy them from it verbatim.

**Tech Stack:** Next.js 16.5, TypeScript, Node 24 built-in test runner (type stripping, no new dependency), puppeteer e2e walkthrough.

Roles (docs/agent-team.md): web-dev for `src/`, qa for `e2e/`, ux-designer for copy review. All tasks are `- UX` (visible copy).

---

### Task 1: Content contract test - UX

**Files:**
- Create: `src/lib/content.test.ts`
- Modify: `package.json` (scripts)

- [ ] **Step 1: Write the failing test**

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { CATS, CR, D, ST } from "./content.ts";

const TITLES = ["Labas, Gemini", "Tikslus prašymas", "Laiškas Kalėdų Seneliui", "Faktų detektyvas", "Neegzistuojantis žvėris", "Taip ar ne", "Šventinė vakarienė", "Gyvas atvirukas", "Ką mato Gemini?", "Šeimos kahoot", "Sukčių žinutė", "Pagauk snaigę", "Gemini mokytojas", "Stalo žaidimas", "Komiksas", "Kalėdinis pianinas", "Paaiškink paprastai", "Pakeisk pats", "Kūčių burtai", "Komandos diena", "Dovanų tyrėjas", "Didžiojo projekto planas", "Gamyba ir šlifavimas", "Kūčių premjera"];

test("24 days in the agreed order", () => {
  assert.deepEqual(D.map((x) => x.t), TITLES);
  assert.equal(ST.length, 24);
});

test("every day is complete and uses a known category", () => {
  for (const x of D) {
    for (const f of ["t", "k", "r", "b", "p"] as const) assert.ok(x[f].trim(), `${x.t}: ${f} empty`);
    assert.ok(x.c in CATS, `${x.t}: unknown category ${x.c}`);
    assert.ok(x.m > 0);
  }
  assert.equal(CATS.kas[0], "Kasdienybė");
});

test("scoring flags stay on the team day and the finale only", () => {
  assert.deepEqual(D.flatMap((x, i) => (x.team ? [i + 1] : [])), [20]);
  assert.deepEqual(D.flatMap((x, i) => (x.dbl ? [i + 1] : [])), [24]);
});

test("tasks speak about Gemini, not to an elf", () => {
  for (const x of D) for (const s of [x.k, x.r, x.b]) assert.doesNotMatch(s, /\belf(as|ui|u|o|ą)\b/i, x.t);
  assert.equal(CR[2], "Kaip kalbėjosi su Gemini");
});
```

- [ ] **Step 2: Add the script** in `package.json`: `"test": "node --test src/lib/content.test.ts"`.

- [ ] **Step 3: Run `pnpm test`.** Expected: FAIL on titles, `CATS.kas` and `CR[2]`.

### Task 2: New days, categories, story lines, criteria - UX

**Files:** Modify `src/lib/content.ts`

- [ ] **Step 1:** Header comment: "Calendar content: 24 tasks for all ages, done in the Gemini app (spec 2026-12-03-tasks-for-all-ages)."
- [ ] **Step 2:** `CatKey` gains `"kas"`; `CATS` gains `kas:['Kasdienybė','#2fa39a']`.
- [ ] **Step 3:** Replace `D` with the 24 days of the spec section "The 24 days", fields `t,c,m,k,r,b,p`, `team:1` on day 20, `dbl:1` on day 24. Strings verbatim from the spec.
- [ ] **Step 4:** Replace `ST` with the spec section "Story lines per day"; lines marked "same" keep the old text of that task's old line (old index: Burtažodžių 2, faktų rūkas 4, atvirukas 6, snaigės 9, mokytojas 14, stalo žaidimas 13, komiksas 15, muzika 12, burtai 18, komanda 20, planas 22, šlifavimas 23, premjera 24).
- [ ] **Step 5:** `CR[2] = 'Kaip kalbėjosi su Gemini'`.
- [ ] **Step 6:** `pnpm test` - Expected: PASS (4 tests).

### Task 3: Gemini texts - UX

**Files:** Modify `src/lib/elf.ts`

- [ ] **Step 1:** In `gemText`, replace "be slengo ir be išgalvotų žodžių, trumpai, draugiškai ir tinkamai vaikams." with: "Dalyviai yra įvairaus amžiaus, nuo vaikų iki senelių, dauguma AI naudoja pirmą kartą. Kalbėk trumpai ir draugiškai, be slengo, angliškų žodžių ir neaiškių terminų; jei terminas būtinas, paaiškink jį vienu sakiniu."
- [ ] **Step 2:** In `dayText`, `Bonusas:` becomes `Premija:`.

### Task 4: Screen wording - UX

**Files:** Modify `src/components/GeminiPanel.tsx:12`, `src/components/SubmitBox.tsx:32`, `src/app/diena/[d]/page.tsx:68`, `src/app/admin/page.tsx:43`, `src/app/taisykles/page.tsx`, `src/app/globals.css:7` (comment)

- [ ] "kalbėkis su elfu" -> "kalbėkis su Gemini"
- [ ] "Tavo geriausia žinutė elfui" -> "Tavo geriausia žinutė Gemini"
- [ ] "Žinutė elfui:" -> "Žinutė Gemini:" (day page and admin)
- [ ] Rules: "paklausiu suaugusiųjų" -> "paklausiu kito šeimos nario"; rule 3 -> "<b>Keista? Sustoju ir parodau.</b> Jei AI pasako ką nors nemalonaus ar keisto, parodau kitam šeimos nariui."
- [ ] CSS comment "chat with the elf" -> "Gemini panel".

### Task 5: Persona seed matches new day 1 - qa

**Files:** Modify `e2e/seed-personas.mjs:28-30`

- [ ] Day 1 hand-ins describe the new task: Ugnė "5 klausimai apie Kalėdas kitose šalyse; labiausiai nustebino Japonijos KFC tradicija.", prompt "Kaip Kalėdas švenčia Japonijoje?"; Elzė "Mama užrašė: Elzė paklausė, ar Australijoje Kalėdų Senelis maudosi jūroje.", prompt "ar Australijoje šilta per Kalėdas". Other seed rows unchanged.

### Task 6: Verify and commit

- [ ] `npx tsc --noEmit -p . && pnpm lint && pnpm test && pnpm build` - all exit 0, full output read.
- [ ] `pnpm e2e` (dev server on 3100, local Supabase up) - exit 0, screenshots of day 1 and day 10 looked at.
- [ ] Persona agents persona-6yo, persona-11yo, persona-senior on the persona stack read days 1, 6, 10, 17; copy fixes go into the spec and content.
- [ ] Commit named paths only, after the chained checks pass.

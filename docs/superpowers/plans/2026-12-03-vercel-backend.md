# Vercel Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-file advent calendar into a Vite + TypeScript project on Vercel with a Neon Postgres backend, so every family device shares the same data and the Gemini key stays on the server.

**Architecture:** Static Vite build plus Vercel Functions in `api/` (Web `Request`/`Response` signature). Functions are thin: they call handlers in `server/handlers/` that take injected `Deps` (db, env, clock, random, fetch), which makes them testable against an in-process Postgres (PGlite). Pure game rules live in `src/domain/` and are shared by the browser and the server. The browser polls `GET /api/state` every 10 s.

**Tech Stack:** Node 22, TypeScript (NodeNext modules, `.js` import suffixes), Vite 6, Vitest 3, Drizzle ORM + drizzle-kit, `@neondatabase/serverless` (WebSocket Pool, supports transactions), `ws`, zod 3, `@electric-sql/pglite` (tests), ESLint 9 + typescript-eslint.

**Spec:** `docs/superpowers/specs/2026-12-03-vercel-backend-design.md`

**Source of the port:** `git show abcc2c2:index.html` (758 lines). Line numbers below refer to that file.

---

## Spec amendments made while planning (apply in Task 1)

1. `participants.id` is the participant's position (0, 1, 2, ...) assigned on insert; there is no separate `position` column. This keeps the old index `k` equal to the id, which makes the UI port and the import trivial.
2. `treat_awards` stores `treat_name` (not `treat_id`), as the current page does. Editing the treat list then never breaks past awards.
3. `GET /api/state` omits `html` and `image` of submissions (it returns `hasHtml`, `hasImage`); `GET /api/submissions/:day/:pid` returns the content. Polling stays small.
4. `DELETE /api/submissions/:day/:pid` is dropped (nothing in the UI uses it).
5. `PUT /api/submissions` field semantics for `html`/`image`: omitted = keep, `null` = clear, string = set.
6. Two cookies: `adv_family` (60 days) and `adv_parent` (12 h), so leaving or expiring parent mode does not log the device out.
7. Days unlock by the Europe/Vilnius date on the server.

## File structure

```
package.json, package-lock.json, tsconfig.json, vite.config.ts, vitest.config.ts,
eslint.config.js, drizzle.config.ts, vercel.json, .env.example, .gitignore (modify)
.github/workflows/ci.yml
index.html                       markup only (modify)
README.md                        (rewrite)
drizzle/                         generated SQL migrations
src/
  main.ts                        bootstrap
  styles.css                     CSS moved from index.html
  store.ts                       last state, polling, subscribers
  api/client.ts                  typed fetch layer, ApiError
  content/days.ts                DAYS, CATS, CR
  content/story.ts               ELVES, ST, ename
  content/treats0.ts             TREATS0
  content/prompts.ts             systemPrompt(day, name)
  domain/types.ts                shared types, subKey
  domain/calendar.ts             isOpen, today helpers, weekday
  domain/participants.ts         nameOf, activeIds, crew
  domain/scoring.ts              score, winners, stats
  domain/treats.ts               treatsLeft, pickTreat
  domain/*.test.ts
  ui/dom.ts                      esc, el, reducedMotion
  ui/status.ts                   setSync, report, onAuthLost
  ui/view.ts                     open day + editing set
  ui/header.ts                   kids, grid, legend, story text
  ui/day-card.ts                 day dialog: submit, evaluate, wheel
  ui/workshop.ts                 AI workshop
  ui/parent.ts                   parent panel
  ui/treats.ts                   treat table and editor
  ui/login.ts                    family password screen
  ui/legacy/elves.js             elfSvg, mini (moved verbatim)
  ui/legacy/ornament.js          3D straw ornament (moved verbatim)
  ui/legacy/hero.js              chaos-to-order hero (moved verbatim)
  ui/legacy/intro.js             elves intro (moved verbatim)
server/
  db/schema.ts, db/client.ts
  deps.ts                        Deps, Env, prodDeps
  http.ts                        HttpError, json, body, route, segments
  auth.ts                        cookies, HMAC, PIN hashing
  repo/seed.ts, repo/state.ts, repo/submissions.ts, repo/evaluations.ts,
  repo/participants.ts, repo/treats.ts, repo/settings.ts, repo/usage.ts, repo/import.ts
  gemini.ts                      constants, classifyModels, error mapping
  handlers/auth.ts, handlers/calendar.ts, handlers/admin.ts, handlers/gemini.ts
  test/helpers.ts
  **/*.test.ts
api/
  login.ts logout.ts parent.ts state.ts spin.ts treats.ts settings.ts import.ts
  submissions/[day]/[pid].ts  evaluations/[day].ts
  participants/index.ts participants/[id].ts
  gemini/index.ts gemini/models.ts
```

---

### Task 1: Scaffold the project

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.env.example`
- Modify: `.gitignore` (create if missing), `docs/superpowers/specs/2026-12-03-vercel-backend-design.md`

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "adventofai",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": {
    "dev": "vercel dev",
    "build": "tsc --noEmit && vite build",
    "vercel-build": "drizzle-kit migrate && npm run build",
    "test": "vitest run",
    "lint": "eslint .",
    "db:generate": "drizzle-kit generate"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:
```bash
npm i drizzle-orm @neondatabase/serverless ws zod
npm i -D typescript vite vitest drizzle-kit @electric-sql/pglite @types/node @types/ws eslint @eslint/js typescript-eslint globals
```
Expected: `added N packages`, no errors.

- [ ] **Step 3: Write `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "strict": true,
    "noEmit": true,
    "allowJs": true,
    "checkJs": false,
    "skipLibCheck": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "types": ["node", "vite/client"]
  },
  "include": ["src", "server", "api", "*.ts"]
}
```

- [ ] **Step 4: Write `vite.config.ts` and `vitest.config.ts`**

```ts
// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({ build: { outDir: 'dist' } });
```

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['src/**/*.test.ts', 'server/**/*.test.ts'], testTimeout: 20000 } });
```

- [ ] **Step 5: Write `eslint.config.js`**

```js
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'drizzle', '.vercel', 'src/ui/legacy'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  { files: ['**/*.test.ts'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
);
```

- [ ] **Step 6: Write `.env.example` and `.gitignore`**

```
# .env.example - copy to .env.local (vercel env pull does this for you)
DATABASE_URL=postgres://user:pass@host/db?sslmode=require
FAMILY_PASSWORD=change-me
SESSION_SECRET=at-least-32-random-characters-here
GEMINI_API_KEY=your-google-ai-studio-key
```

```
# .gitignore
node_modules
dist
.vercel
.env*
!.env.example
```

- [ ] **Step 7: Apply the spec amendments**

Append the "Spec amendments made while planning" list from this plan to the end of `docs/superpowers/specs/2026-12-03-vercel-backend-design.md` under a heading `## Amendments (2026-12-03, planning)`.

- [ ] **Step 8: Verify tooling runs**

Run: `npx tsc --noEmit && npx vitest run --passWithNoTests && npx eslint .`
Expected: all three exit 0.

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts vitest.config.ts eslint.config.js .env.example .gitignore docs/superpowers/specs
git commit -m "Scaffold Vite + TypeScript project for the Vercel backend"
```

---

### Task 2: Content modules

Static data moves out of `index.html` unchanged.

**Files:**
- Create: `src/content/days.ts`, `src/content/story.ts`, `src/content/treats0.ts`, `src/content/prompts.ts`, `src/content/content.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/content/content.test.ts
import { describe, expect, it } from 'vitest';
import { DAYS, CATS, CR } from './days.js';
import { ST, ELVES, ename } from './story.js';
import { TREATS0 } from './treats0.js';
import { systemPrompt } from './prompts.js';

describe('content', () => {
  it('has 24 days, each with a known category and a story line', () => {
    expect(DAYS).toHaveLength(24);
    expect(ST).toHaveLength(24);
    for (const d of DAYS) expect(CATS[d.c]).toBeDefined();
  });
  it('flags day 20 as team day and day 24 as double points', () => {
    expect(DAYS[19]!.team).toBe(1);
    expect(DAYS[23]!.dbl).toBe(1);
  });
  it('has 4 criteria, 4 elves and 21 default treats', () => {
    expect(CR).toHaveLength(4);
    expect(ELVES).toHaveLength(4);
    expect(ename(0)).toBe('AIstė');
    expect(TREATS0).toHaveLength(21);
  });
  it('builds the elf system prompt with day, topic and name', () => {
    const p = systemPrompt(5, 'Austėja');
    expect(p).toContain('Tu esi AIstė');
    expect(p).toContain('Šiandien 5 diena, tema „Mano pirmas tinklalapis“');
    expect(p).toContain('dalyviu vardu Austėja');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/content`
Expected: FAIL, cannot resolve `./days.js`.

- [ ] **Step 3: Write `src/content/days.ts`**

Header, then lines 323-349 of the source and line 447, converted to typed exports:

```ts
export type Cat = 'pok' | 'kur' | 'kod' | 'zai' | 'sau' | 'kom';
export interface Day { t: string; c: Cat; m: number; s: string; k: string; p: string; l: string; b: string; team?: 1; dbl?: 1 }

export const CATS: Record<Cat, [string, string]> = /* line 323 object literal, unchanged */;
export const DAYS: Day[] = /* lines 325-348: the 24 object literals of `D`, unchanged */;
export const CR = ['Idėja ir kūrybiškumas', 'Veikia, užbaigta', 'Darbas su AI (promptai)', 'Pastangos ir pristatymas'];
```

Copy the literals with a script so nothing is retyped:

```bash
git show abcc2c2:index.html | sed -n 323p | sed 's/^const CATS=/export const CATS: Record<Cat, [string, string]> = /' > /tmp/cats.txt
git show abcc2c2:index.html | sed -n 324,349p | sed '1s/^const D=\[/export const DAYS: Day[] = [/' > /tmp/days.txt
```
Paste both after the two type lines, then the `CR` line.

- [ ] **Step 4: Write `src/content/story.ts`**

```ts
export interface Elf { n: string; c: string; h: string; t: string }
export const ELVES: Elf[] = /* line 350 array literal, unchanged */;
export const ename = (i: number): string => 'AI' + ELVES[i]!.n;
export const ST: [number, string][] = /* lines 352-375 array literal, unchanged */;
```

- [ ] **Step 5: Write `src/content/treats0.ts`**

```ts
export interface TreatSeed { n: string; q: number }
export const TREATS0: TreatSeed[] = /* lines 448-453 array literal, unchanged */;
```

- [ ] **Step 6: Write `src/content/prompts.ts`**

```ts
import { DAYS } from './days.js';
import { ST, ename } from './story.js';

/** System prompt for the day's elf; built on the server so the browser cannot change it. */
export function systemPrompt(day: number, name: string): string {
  const d = DAYS[day - 1]!;
  return `Tu esi ${ename(ST[day - 1]![0])}, linksmas AI elfas iš šeimos AI advento kalendoriaus. Šiandien ${day} diena, tema „${d.t}“. Užduotis: ${d.k} Kalbiesi su dalyviu vardu ${name}. Kalbėk lietuviškai, trumpai, draugiškai ir tinkamai vaikams. Neklausk asmeninės informacijos. Skatink paties dalyvio idėjas ir kartais paklausk, ką jis norėtų pakeisti. Kai prašoma sukurti tinklalapį, žaidimą ar programėlę, grąžink VIENĄ pilną HTML dokumentą viename \`\`\`html bloke, su visu CSS ir JavaScript viduje, be jokių išorinių failų ir nuorodų, gražų ir veikiantį lange iki 800x600. Kai taisai, visada grąžink visą atnaujintą dokumentą. Po kodo parašyk 1-2 sakinius, ką padarei.`;
}
```

- [ ] **Step 7: Run tests**

Run: `npx vitest run src/content && npx tsc --noEmit`
Expected: 4 passed; tsc exit 0.

- [ ] **Step 8: Commit**

```bash
git add src/content
git commit -m "Move calendar content into typed modules"
```

---

### Task 3: Domain rules

**Files:**
- Create: `src/domain/types.ts`, `src/domain/calendar.ts`, `src/domain/participants.ts`, `src/domain/scoring.ts`, `src/domain/treats.ts`
- Test: `src/domain/domain.test.ts`

- [ ] **Step 1: Write `src/domain/types.ts`** (types only, nothing to test)

```ts
export type Pid = number;
export type Role = 'family' | 'parent';

export interface Participant { id: Pid; name: string; hidden: boolean }
export interface Submission { link: string; what: string; prompt: string; bonus: boolean; hasHtml: boolean; hasImage: boolean; at: number }
export interface SubmissionContent { html: string | null; image: string | null }
export interface Evaluation { sc: Record<Pid, number[]>; bon: Record<Pid, boolean>; tr: Record<Pid, string>; at: number }
export interface Treat { name: string; quantity: number }
export interface Settings { allUnlocked: boolean; pinSet: boolean; geminiModel: string | null; imageModel: string | null; geminiReady: boolean }

export interface CalendarState {
  participants: Participant[];
  settings: Settings;
  subs: Record<string, Submission>;
  evals: Record<number, Evaluation>;
  treats: Treat[];
  role: Role;
}

export const subKey = (day: number, pid: Pid): string => `${day}_${pid}`;
```

- [ ] **Step 2: Write the failing tests**

```ts
// src/domain/domain.test.ts
import { describe, expect, it } from 'vitest';
import type { CalendarState, Evaluation, Submission } from './types.js';
import { isOpen, vilniusToday, isoDateVilnius } from './calendar.js';
import { activeIds, crew, nameOf } from './participants.js';
import { score, stats, winners } from './scoring.js';
import { pickTreat, treatsLeft } from './treats.js';

const sub = (): Submission => ({ link: '', what: 'x', prompt: '', bonus: false, hasHtml: false, hasImage: false, at: 0 });
const ev = (sc: Record<number, number[]>, bon: Record<number, boolean> = {}, tr: Record<number, string> = {}): Evaluation => ({ sc, bon, tr, at: 0 });
const base = (over: Partial<CalendarState> = {}): CalendarState => ({
  participants: [{ id: 0, name: 'Kajus', hidden: false }, { id: 1, name: 'Austėja', hidden: false }, { id: 2, name: 'Ruta', hidden: true }],
  settings: { allUnlocked: false, pinSet: true, geminiModel: null, imageModel: null, geminiReady: false },
  subs: {}, evals: {}, treats: [{ name: 'A', quantity: 2 }, { name: 'B', quantity: 1 }], role: 'family', ...over,
});

describe('calendar', () => {
  it('opens days up to today in December, all in January, all when unlocked', () => {
    expect(isOpen(3, { month: 11, date: 3 }, false)).toBe(true);
    expect(isOpen(4, { month: 11, date: 3 }, false)).toBe(false);
    expect(isOpen(24, { month: 0, date: 2 }, false)).toBe(true);
    expect(isOpen(24, { month: 10, date: 30 }, true)).toBe(true);
    expect(isOpen(1, { month: 10, date: 30 }, false)).toBe(false);
  });
  it('uses the Vilnius date, not UTC', () => {
    const lateUtc = new Date('2026-12-09T23:30:00Z'); // 01:30 on Dec 10 in Vilnius
    expect(vilniusToday(lateUtc)).toEqual({ month: 11, date: 10 });
    expect(isoDateVilnius(lateUtc)).toBe('2026-12-10');
  });
});

describe('participants', () => {
  it('names, active ids and crew text', () => {
    const s = base();
    expect(nameOf(s, 1)).toBe('Austėja');
    expect(nameOf(s, 7)).toBe('Dalyvis 8');
    expect(activeIds(s)).toEqual([0, 1]);
    expect(crew(s)).toBe('Kajus ir Austėja');
  });
});

describe('scoring', () => {
  it('sums criteria plus bonus, zero without submission, doubles day 24', () => {
    const s = base({ subs: { '1_0': sub(), '24_0': sub() }, evals: { 1: ev({ 0: [5, 4, 3, 2], 1: [5, 5, 5, 5] }, { 0: true }), 24: ev({ 0: [1, 1, 1, 1] }) } });
    expect(score(s, 1, 0)).toBe(16);
    expect(score(s, 1, 1)).toBe(0);
    expect(score(s, 24, 0)).toBe(8);
  });
  it('shares the win on ties and gives every submitter the team day', () => {
    const s = base({ subs: { '1_0': sub(), '1_1': sub(), '20_0': sub(), '20_1': sub() },
      evals: { 1: ev({ 0: [3, 3, 3, 3], 1: [3, 3, 3, 3] }), 20: ev({ 0: [5, 5, 5, 5], 1: [1, 1, 1, 1] }) } });
    expect(winners(s, 1)).toEqual([0, 1]);
    expect(winners(s, 20)).toEqual([0, 1]);
    expect(winners(s, 2)).toEqual([]);
  });
  it('counts points, wins, submissions and treats per participant', () => {
    const s = base({ subs: { '1_0': sub(), '1_1': sub() }, evals: { 1: ev({ 0: [5, 5, 5, 5], 1: [1, 1, 1, 1] }, {}, { 0: 'A' }) } });
    expect(stats(s, 0)).toEqual({ points: 20, wins: 1, submitted: 1, treats: 1 });
    expect(stats(s, 1)).toEqual({ points: 4, wins: 0, submitted: 1, treats: 0 });
  });
});

describe('treats', () => {
  it('subtracts awarded treats by name and never goes negative', () => {
    const left = treatsLeft([{ name: 'A', quantity: 2 }, { name: 'B', quantity: 1 }], { 1: ev({}, {}, { 0: 'B', 1: 'B' }), 2: ev({}, {}, { 0: 'A' }) });
    expect(left).toEqual([{ name: 'A', quantity: 2, left: 1 }, { name: 'B', quantity: 1, left: 0 }]);
  });
  it('picks weighted by stock and returns null when empty', () => {
    const left = [{ name: 'A', quantity: 1, left: 1 }, { name: 'B', quantity: 3, left: 3 }];
    expect(pickTreat(left, () => 0)).toBe('A');
    expect(pickTreat(left, () => 0.99)).toBe('B');
    expect(pickTreat([{ name: 'A', quantity: 1, left: 0 }], () => 0)).toBeNull();
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/domain`
Expected: FAIL, cannot resolve `./calendar.js`.

- [ ] **Step 4: Write `src/domain/calendar.ts`**

```ts
export interface Today { month: number; date: number }

export const WEEKDAYS = ['Sk', 'Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št'];
export const localToday = (d: Date): Today => ({ month: d.getMonth(), date: d.getDate() });

export function vilniusToday(d: Date): Today {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vilnius', month: 'numeric', day: 'numeric' }).formatToParts(d);
  const n = (t: string): number => Number(parts.find(p => p.type === t)?.value);
  return { month: n('month') - 1, date: n('day') };
}

export const isoDateVilnius = (d: Date): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vilnius' }).format(d);

/** Doors open by date in December, all of them in January, or all when the parent unlocked them. */
export const isOpen = (day: number, today: Today, allUnlocked: boolean): boolean =>
  allUnlocked || (today.month === 11 && today.date >= day) || today.month === 0;

export const weekday = (day: number): number => new Date(2026, 11, day).getDay();
```

- [ ] **Step 5: Write `src/domain/participants.ts`**

```ts
import type { CalendarState, Pid } from './types.js';

export const nameOf = (s: CalendarState, k: Pid): string => s.participants.find(p => p.id === k)?.name || `Dalyvis ${k + 1}`;
export const activeIds = (s: CalendarState): Pid[] => s.participants.filter(p => !p.hidden).map(p => p.id);
export function crew(s: CalendarState): string {
  const n = activeIds(s).map(k => nameOf(s, k));
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} ir ${n[n.length - 1]}`;
}
```

- [ ] **Step 6: Write `src/domain/scoring.ts`**

```ts
import { DAYS } from '../content/days.js';
import { activeIds } from './participants.js';
import { subKey, type CalendarState, type Pid } from './types.js';

/** 4 criteria 1-5, bonus +2, day 24 doubled; a missing submission scores 0. */
export function score(s: CalendarState, day: number, k: Pid): number {
  const e = s.evals[day];
  if (!e || !s.subs[subKey(day, k)]) return 0;
  const sum = (e.sc[k] ?? []).reduce((a, b) => a + (Number(b) || 0), 0) + (e.bon[k] ? 2 : 0);
  return DAYS[day - 1]!.dbl ? sum * 2 : sum;
}

/** Everyone with the top score wins (ties share); on the team day every submitter wins. */
export function winners(s: CalendarState, day: number): Pid[] {
  if (!s.evals[day]) return [];
  const has = activeIds(s).filter(k => s.subs[subKey(day, k)]);
  if (!has.length || DAYS[day - 1]!.team) return has;
  const top = Math.max(...has.map(k => score(s, day, k)));
  return has.filter(k => score(s, day, k) === top);
}

export interface Stats { points: number; wins: number; submitted: number; treats: number }

export function stats(s: CalendarState, k: Pid): Stats {
  const r: Stats = { points: 0, wins: 0, submitted: 0, treats: 0 };
  for (let d = 1; d <= 24; d++) {
    if (s.subs[subKey(d, k)]) r.submitted++;
    const e = s.evals[d];
    if (!e) continue;
    r.points += score(s, d, k);
    if (winners(s, d).includes(k)) r.wins++;
    if (e.tr[k]) r.treats++;
  }
  return r;
}
```

- [ ] **Step 7: Write `src/domain/treats.ts`**

```ts
import type { Evaluation, Treat } from './types.js';

export interface TreatLeft { name: string; quantity: number; left: number }

export function treatsLeft(treats: Treat[], evals: Record<number, Evaluation>): TreatLeft[] {
  const used = new Map<string, number>();
  for (const e of Object.values(evals)) for (const t of Object.values(e.tr)) used.set(t, (used.get(t) ?? 0) + 1);
  return treats.map(t => ({ name: t.name, quantity: t.quantity, left: Math.max(0, t.quantity - (used.get(t.name) ?? 0)) }));
}

/** Each remaining unit is one ticket, so stock weights the draw. */
export function pickTreat(left: TreatLeft[], random: () => number): string | null {
  const pool = left.flatMap(t => Array<string>(t.left).fill(t.name));
  return pool.length ? pool[Math.floor(random() * pool.length)]! : null;
}
```

- [ ] **Step 8: Run tests**

Run: `npx vitest run src/domain && npx tsc --noEmit`
Expected: 8 passed; tsc exit 0.

- [ ] **Step 9: Commit**

```bash
git add src/domain
git commit -m "Extract scoring, winners, treats and unlock rules into tested domain module"
```

---

### Task 4: Database schema, migration and test harness

**Files:**
- Create: `server/db/schema.ts`, `server/db/client.ts`, `drizzle.config.ts`, `drizzle/*` (generated), `server/deps.ts`, `server/test/helpers.ts`, `server/db/schema.test.ts`

- [ ] **Step 1: Write `server/db/schema.ts`**

```ts
import { boolean, date, integer, jsonb, pgTable, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const participants = pgTable('participants', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  hidden: boolean('hidden').notNull().default(false),
});

export const settings = pgTable('settings', {
  id: integer('id').primaryKey(),
  allUnlocked: boolean('all_unlocked').notNull().default(false),
  pinHash: text('pin_hash'),
  geminiModel: text('gemini_model'),
  imageModel: text('image_model'),
});

export const submissions = pgTable('submissions', {
  day: integer('day').notNull(),
  participantId: integer('participant_id').notNull().references(() => participants.id),
  link: text('link').notNull().default(''),
  what: text('what').notNull().default(''),
  prompt: text('prompt').notNull().default(''),
  bonus: boolean('bonus').notNull().default(false),
  html: text('html'),
  image: text('image'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.day, t.participantId] })]);

export const evaluations = pgTable('evaluations', {
  day: integer('day').primaryKey(),
  scores: jsonb('scores').$type<Record<string, number[]>>().notNull(),
  bonus: jsonb('bonus').$type<Record<string, boolean>>().notNull(),
  evaluatedAt: timestamp('evaluated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const treats = pgTable('treats', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  quantity: integer('quantity').notNull(),
  position: integer('position').notNull(),
});

export const treatAwards = pgTable('treat_awards', {
  day: integer('day').notNull(),
  participantId: integer('participant_id').notNull(),
  treatName: text('treat_name').notNull(),
}, t => [primaryKey({ columns: [t.day, t.participantId] })]);

export const geminiUsage = pgTable('gemini_usage', {
  day: date('day').primaryKey(),
  count: integer('count').notNull(),
});
```

- [ ] **Step 2: Write `drizzle.config.ts` and generate the migration**

```ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './server/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL ?? '' },
});
```

Run: `npx drizzle-kit generate --name init`
Expected: `drizzle/0000_init.sql` and `drizzle/meta/*` created, 7 tables listed.

- [ ] **Step 3: Write `server/db/client.ts`**

```ts
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import ws from 'ws';
import * as schema from './schema.js';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
/** What repo functions need; satisfied by both Db and a transaction. */
export type Q = Pick<Db, 'select' | 'insert' | 'update' | 'delete'>;

let cached: Db | undefined;

export function getDb(): Db {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  neonConfig.webSocketConstructor = ws;
  cached = drizzle(new Pool({ connectionString: url }), { schema }) as unknown as Db;
  return cached;
}
```

- [ ] **Step 4: Write `server/deps.ts`**

```ts
import { getDb, type Db } from './db/client.js';

export interface Env { familyPassword: string; sessionSecret: string; geminiKey: string }
export interface Deps { db: Db; env: Env; now: () => Date; random: () => number; fetch: typeof fetch }

export function readEnv(e: NodeJS.ProcessEnv = process.env): Env {
  const need = (k: string): string => {
    const v = e[k];
    if (!v) throw new Error(`${k} is not set`);
    return v;
  };
  const sessionSecret = need('SESSION_SECRET');
  if (sessionSecret.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters');
  return { familyPassword: need('FAMILY_PASSWORD'), sessionSecret, geminiKey: need('GEMINI_API_KEY') };
}

let prod: Deps | undefined;

export function prodDeps(): Deps {
  prod ??= { db: getDb(), env: readEnv(), now: () => new Date(), random: Math.random, fetch: globalThis.fetch.bind(globalThis) };
  return prod;
}
```

- [ ] **Step 5: Write `server/test/helpers.ts`**

```ts
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../db/schema.js';
import type { Db } from '../db/client.js';
import type { Deps } from '../deps.js';

export async function testDb(): Promise<Db> {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: 'drizzle' });
  return db as unknown as Db;
}

/** Fixed clock: 10 December 2026, so days 1-10 are open. */
export const NOW = new Date('2026-12-10T10:00:00Z');

export function testDeps(db: Db, over: Partial<Deps> = {}): Deps {
  return {
    db,
    env: { familyPassword: 'eglute', sessionSecret: 's'.repeat(32), geminiKey: 'gk' },
    now: () => NOW,
    random: () => 0,
    fetch: (() => { throw new Error('unexpected fetch'); }) as typeof fetch,
    ...over,
  };
}

export function req(method: string, path: string, body?: unknown, cookie?: string): Request {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (cookie) headers.cookie = cookie;
  return new Request(`http://test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

/** Turns Set-Cookie headers into a Cookie header value. */
export function cookiesFrom(res: Response): string {
  return res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
}
```

- [ ] **Step 6: Write the schema smoke test**

```ts
// server/db/schema.test.ts
import { expect, it } from 'vitest';
import { sql } from 'drizzle-orm';
import { testDb } from '../test/helpers.js';

it('migration creates all tables', async () => {
  const db = await testDb();
  const r = await db.execute(sql`select table_name from information_schema.tables where table_schema = 'public' order by 1`);
  expect(r.rows.map(x => (x as { table_name: string }).table_name)).toEqual(
    ['evaluations', 'gemini_usage', 'participants', 'settings', 'submissions', 'treat_awards', 'treats']);
});
```

- [ ] **Step 7: Run it**

Run: `npx vitest run server/db && npx tsc --noEmit`
Expected: 1 passed; tsc exit 0. If `db.execute` returns a different shape under PGlite, read `r.rows`; that is the PGlite shape.

- [ ] **Step 8: Commit**

```bash
git add server drizzle drizzle.config.ts
git commit -m "Add Postgres schema, initial migration and PGlite test harness"
```

---

### Task 5: HTTP helpers and auth

**Files:**
- Create: `server/http.ts`, `server/auth.ts`
- Test: `server/auth.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// server/auth.test.ts
import { describe, expect, it } from 'vitest';
import { checkPin, hashPin, passwordMatches, readRole, sessionCookie, sign, verify } from './auth.js';
import { NOW } from './test/helpers.js';

const secret = 'x'.repeat(32);

describe('session tokens', () => {
  it('round-trips a role and rejects tampering and expiry', () => {
    const t = sign('parent', secret, NOW);
    expect(verify(t, secret, NOW)).toBe('parent');
    expect(verify(t.replace('parent', 'family'), secret, NOW)).toBeNull();
    expect(verify(t, 'y'.repeat(32), NOW)).toBeNull();
    expect(verify(t, secret, new Date(NOW.getTime() + 13 * 3600_000))).toBeNull();
  });
  it('reads parent over family from cookies', () => {
    const fam = sessionCookie('family', secret, NOW).split(';')[0];
    const par = sessionCookie('parent', secret, NOW).split(';')[0];
    const r = (c: string) => new Request('http://t/', { headers: { cookie: c } });
    expect(readRole(r(fam!), secret, NOW)).toBe('family');
    expect(readRole(r(`${fam}; ${par}`), secret, NOW)).toBe('parent');
    expect(readRole(r('other=1'), secret, NOW)).toBeNull();
  });
  it('sets HttpOnly, Secure, SameSite=Lax cookies', () => {
    expect(sessionCookie('family', secret, NOW)).toMatch(/^adv_family=.+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=5184000$/);
  });
});

describe('secrets', () => {
  it('hashes and checks a PIN', () => {
    const h = hashPin('1234');
    expect(h).not.toContain('1234');
    expect(checkPin('1234', h)).toBe(true);
    expect(checkPin('1235', h)).toBe(false);
  });
  it('compares passwords exactly', () => {
    expect(passwordMatches('eglute', 'eglute')).toBe(true);
    expect(passwordMatches('Eglute', 'eglute')).toBe(false);
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run server/auth.test.ts`
Expected: FAIL, cannot resolve `./auth.js`.

- [ ] **Step 3: Write `server/http.ts`**

```ts
import type { ZodType } from 'zod';
import { prodDeps, type Deps } from './deps.js';

export class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function json(body: unknown, status = 200, cookies: string[] = []): Response {
  const headers = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  for (const c of cookies) headers.append('set-cookie', c);
  return new Response(JSON.stringify(body), { status, headers });
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try { raw = await req.json(); } catch { throw new HttpError(400, 'Netinkamas JSON'); }
  const r = schema.safeParse(raw);
  if (!r.success) throw new HttpError(400, 'Netinkami duomenys');
  return r.data;
}

/** Path segments after /api, e.g. /api/submissions/3/1 -> ['submissions', '3', '1']. */
export function segments(req: Request): string[] {
  return new URL(req.url).pathname.split('/').filter(Boolean).slice(1);
}

export function intSegment(req: Request, index: number, min: number, max: number): number {
  const v = Number(segments(req)[index]);
  if (!Number.isInteger(v) || v < min || v > max) throw new HttpError(404, 'Nerasta');
  return v;
}

export type Handler = (deps: Deps, req: Request) => Promise<Response>;

/** Adapts a handler to a Vercel Function: production deps, errors as JSON. */
export function route(h: Handler): (req: Request) => Promise<Response> {
  return async req => {
    try {
      return await h(prodDeps(), req);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Serverio klaida' }, 500);
    }
  };
}
```

- [ ] **Step 4: Write `server/auth.ts`**

```ts
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Role } from '../src/domain/types.js';
import type { Deps } from './deps.js';
import { HttpError } from './http.js';

const TTL: Record<Role, number> = { family: 60 * 86400, parent: 12 * 3600 };
const NAME: Record<Role, string> = { family: 'adv_family', parent: 'adv_parent' };

const mac = (payload: string, secret: string): string => createHmac('sha256', secret).update(payload).digest('base64url');

function safeEqual(a: string | Buffer, b: string | Buffer): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function sign(role: Role, secret: string, now: Date): string {
  const payload = `${role}.${Math.floor(now.getTime() / 1000) + TTL[role]}`;
  return `${payload}.${mac(payload, secret)}`;
}

export function verify(token: string, secret: string, now: Date): Role | null {
  const [role, exp, sig] = token.split('.');
  if ((role !== 'family' && role !== 'parent') || !exp || !sig) return null;
  if (!safeEqual(sig, mac(`${role}.${exp}`, secret))) return null;
  return Number(exp) * 1000 > now.getTime() ? role : null;
}

export const sessionCookie = (role: Role, secret: string, now: Date): string =>
  `${NAME[role]}=${sign(role, secret, now)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${TTL[role]}`;

export const clearCookie = (role: Role): string => `${NAME[role]}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

function cookie(req: Request, name: string): string | null {
  const m = (req.headers.get('cookie') ?? '').match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1]! : null;
}

export function readRole(req: Request, secret: string, now: Date): Role | null {
  for (const role of ['parent', 'family'] as const) {
    const t = cookie(req, NAME[role]);
    if (t && verify(t, secret, now) === role) return role;
  }
  return null;
}

export function requireRole(req: Request, deps: Deps, need: Role): Role {
  const role = readRole(req, deps.env.sessionSecret, deps.now());
  if (!role) throw new HttpError(401, 'Reikia prisijungti');
  if (need === 'parent' && role !== 'parent') throw new HttpError(403, 'Reikia tėvų režimo');
  return role;
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${scryptSync(pin, salt, 32).toString('base64url')}`;
}

export function checkPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split('.');
  if (!salt || !hash) return false;
  return safeEqual(scryptSync(pin, Buffer.from(salt, 'base64url'), 32).toString('base64url'), hash);
}

/** Hash both sides so the comparison is constant-time regardless of length. */
export const passwordMatches = (given: string, expected: string): boolean =>
  safeEqual(createHmac('sha256', 'pw').update(given).digest(), createHmac('sha256', 'pw').update(expected).digest());
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run server/auth.test.ts && npx tsc --noEmit`
Expected: 5 passed; tsc exit 0.

- [ ] **Step 6: Commit**

```bash
git add server/http.ts server/auth.ts server/auth.test.ts
git commit -m "Add HTTP helpers, signed session cookies and PIN hashing"
```

---

### Task 6: State read model and seeding

**Files:**
- Create: `server/repo/seed.ts`, `server/repo/state.ts`
- Test: `server/repo/state.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// server/repo/state.test.ts
import { expect, it } from 'vitest';
import { getState } from './state.js';
import { participants, submissions, evaluations, treatAwards, settings } from '../db/schema.js';
import { testDb } from '../test/helpers.js';
import { TREATS0 } from '../../src/content/treats0.js';

it('seeds settings and default treats once and returns an empty calendar', async () => {
  const db = await testDb();
  const s = await getState(db, 'family');
  await getState(db, 'family');
  expect(s.participants).toEqual([]);
  expect(s.settings).toEqual({ allUnlocked: false, pinSet: false, geminiModel: null, imageModel: null, geminiReady: false });
  expect(s.treats).toHaveLength(TREATS0.length);
  expect(s.treats[0]).toEqual({ name: TREATS0[0]!.n, quantity: TREATS0[0]!.q });
  expect(s.role).toBe('family');
});

it('maps rows to the client shape without html or image bodies', async () => {
  const db = await testDb();
  await getState(db, 'family');
  await db.update(settings).set({ pinHash: 'x', geminiModel: 'models/gemini-flash' });
  await db.insert(participants).values([{ id: 0, name: 'Kajus' }, { id: 1, name: 'Austėja', hidden: true }]);
  await db.insert(submissions).values({ day: 1, participantId: 0, what: 'w', html: '<p>x</p>', submittedAt: new Date(1000) });
  await db.insert(evaluations).values({ day: 1, scores: { 0: [5, 5, 5, 5] }, bonus: { 0: true }, evaluatedAt: new Date(2000) });
  await db.insert(treatAwards).values({ day: 1, participantId: 0, treatName: 'Ledinukų lazdelė' });
  const s = await getState(db, 'parent');
  expect(s.participants).toEqual([{ id: 0, name: 'Kajus', hidden: false }, { id: 1, name: 'Austėja', hidden: true }]);
  expect(s.subs['1_0']).toEqual({ link: '', what: 'w', prompt: '', bonus: false, hasHtml: true, hasImage: false, at: 1000 });
  expect(s.evals[1]).toEqual({ sc: { 0: [5, 5, 5, 5] }, bon: { 0: true }, tr: { 0: 'Ledinukų lazdelė' }, at: 2000 });
  expect(s.settings.pinSet).toBe(true);
  expect(s.settings.geminiReady).toBe(true);
  expect(JSON.stringify(s)).not.toContain('<p>x</p>');
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run server/repo/state.test.ts`
Expected: FAIL, cannot resolve `./state.js`.

- [ ] **Step 3: Write `server/repo/seed.ts`**

```ts
import { TREATS0 } from '../../src/content/treats0.js';
import type { Q } from '../db/client.js';
import { settings, treats } from '../db/schema.js';

/** First request on an empty database creates the settings row and the default treat list; later calls are no-ops. */
export async function ensureSeed(db: Q): Promise<void> {
  const created = await db.insert(settings).values({ id: 1 }).onConflictDoNothing().returning({ id: settings.id });
  if (created.length) await db.insert(treats).values(TREATS0.map((t, i) => ({ name: t.n, quantity: t.q, position: i })));
}
```

- [ ] **Step 4: Write `server/repo/state.ts`**

```ts
import { asc, eq, sql } from 'drizzle-orm';
import type { CalendarState, Evaluation, Role, Submission } from '../../src/domain/types.js';
import type { Q } from '../db/client.js';
import { evaluations, participants, settings, submissions, treatAwards, treats } from '../db/schema.js';
import { ensureSeed } from './seed.js';

const numKeys = <T>(o: Record<string, T>): Record<number, T> => Object.fromEntries(Object.entries(o).map(([k, v]) => [Number(k), v]));

export async function getState(db: Q, role: Role): Promise<CalendarState> {
  await ensureSeed(db);
  const ps = await db.select().from(participants).orderBy(asc(participants.id));
  const [st] = await db.select().from(settings).where(eq(settings.id, 1));
  const subRows = await db.select({
    day: submissions.day, pid: submissions.participantId, link: submissions.link, what: submissions.what,
    prompt: submissions.prompt, bonus: submissions.bonus, at: submissions.submittedAt,
    hasHtml: sql<boolean>`${submissions.html} is not null`, hasImage: sql<boolean>`${submissions.image} is not null`,
  }).from(submissions);
  const evRows = await db.select().from(evaluations);
  const awRows = await db.select().from(treatAwards);
  const tRows = await db.select().from(treats).orderBy(asc(treats.position), asc(treats.id));
  if (!st) throw new Error('settings row missing after seed');

  const subs: Record<string, Submission> = {};
  for (const r of subRows) subs[`${r.day}_${r.pid}`] = { link: r.link, what: r.what, prompt: r.prompt, bonus: r.bonus, hasHtml: r.hasHtml, hasImage: r.hasImage, at: r.at.getTime() };

  const evals: Record<number, Evaluation> = {};
  for (const r of evRows) evals[r.day] = { sc: numKeys(r.scores), bon: numKeys(r.bonus), tr: {}, at: r.evaluatedAt.getTime() };
  for (const a of awRows) { const e = evals[a.day]; if (e) e.tr[a.participantId] = a.treatName; }

  return {
    participants: ps.map(p => ({ id: p.id, name: p.name, hidden: p.hidden })),
    settings: { allUnlocked: st.allUnlocked, pinSet: st.pinHash !== null, geminiModel: st.geminiModel, imageModel: st.imageModel, geminiReady: !!st.geminiModel },
    subs, evals, treats: tRows.map(t => ({ name: t.name, quantity: t.quantity })), role,
  };
}
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run server/repo && npx tsc --noEmit`
Expected: 2 passed; tsc exit 0.

- [ ] **Step 6: Commit**

```bash
git add server/repo
git commit -m "Add seeded state read model"
```

---

### Task 7: Write-side repository

**Files:**
- Create: `server/repo/submissions.ts`, `server/repo/evaluations.ts`, `server/repo/participants.ts`, `server/repo/treats.ts`, `server/repo/settings.ts`, `server/repo/usage.ts`
- Test: `server/repo/write.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// server/repo/write.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '../db/client.js';
import { HttpError } from '../http.js';
import { testDb, NOW } from '../test/helpers.js';
import { getState } from './state.js';
import { getSubmissionContent, upsertSubmission } from './submissions.js';
import { deleteEvaluation, insertEvaluation, spin } from './evaluations.js';
import { addParticipant, updateParticipant } from './participants.js';
import { replaceTreats } from './treats.js';
import { setOrCheckPin, updateSettings } from './settings.js';
import { countGeminiCall } from './usage.js';
import { vilniusToday } from '../../src/domain/calendar.js';

const today = vilniusToday(NOW);
const input = { link: '', what: 'zaidimas', prompt: 'p', bonus: false };
let db: Db;

beforeEach(async () => {
  db = await testDb();
  await getState(db, 'family');
  await addParticipant(db, 'Kajus');
  await addParticipant(db, 'Austėja');
});

const status = async (p: Promise<unknown>): Promise<number> => {
  try { await p; return 0; } catch (e) { if (e instanceof HttpError) return e.status; throw e; }
};

describe('participants', () => {
  it('assigns ids by order, restores hidden names, reports duplicates', async () => {
    expect((await getState(db, 'family')).participants.map(p => p.id)).toEqual([0, 1]);
    expect(await addParticipant(db, 'goda')).toBe('exists');
    await updateParticipant(db, 1, { hidden: true });
    expect(await addParticipant(db, 'GODA')).toBe('restored');
    expect(await addParticipant(db, 'Ruta')).toBe('added');
    expect(await status(updateParticipant(db, 9, { name: 'X' }))).toBe(404);
  });
});

describe('submissions', () => {
  it('stores, updates and keeps html unless told otherwise', async () => {
    await upsertSubmission(db, 3, 0, { ...input, html: '<b>1</b>' }, today, NOW);
    await upsertSubmission(db, 3, 0, { ...input, what: 'naujas' }, today, NOW);
    expect(await getSubmissionContent(db, 3, 0)).toEqual({ html: '<b>1</b>', image: null });
    expect((await getState(db, 'family')).subs['3_0']!.what).toBe('naujas');
    await upsertSubmission(db, 3, 0, { ...input, html: null }, today, NOW);
    expect(await getSubmissionContent(db, 3, 0)).toEqual({ html: null, image: null });
  });
  it('rejects locked days, evaluated days, unknown and hidden participants', async () => {
    expect(await status(upsertSubmission(db, 11, 0, input, today, NOW))).toBe(409);
    await insertEvaluation(db, 2, {}, {});
    expect(await status(upsertSubmission(db, 2, 0, input, today, NOW))).toBe(409);
    expect(await status(upsertSubmission(db, 1, 7, input, today, NOW))).toBe(404);
    await updateParticipant(db, 1, { hidden: true });
    expect(await status(upsertSubmission(db, 1, 1, input, today, NOW))).toBe(404);
    expect(await status(getSubmissionContent(db, 1, 0))).toBe(404);
  });
  it('accepts any day once the parent unlocked all', async () => {
    await updateSettings(db, { allUnlocked: true });
    await upsertSubmission(db, 24, 0, input, today, NOW);
    expect((await getState(db, 'family')).subs['24_0']).toBeDefined();
  });
});

describe('evaluations and wheel', () => {
  beforeEach(async () => {
    await upsertSubmission(db, 1, 0, input, today, NOW);
    await upsertSubmission(db, 1, 1, input, today, NOW);
    await replaceTreats(db, [{ name: 'A', quantity: 1 }]);
  });
  it('lets only an unawarded winner spin, within stock', async () => {
    expect(await status(spin(db, 1, 0, () => 0))).toBe(409); // not evaluated yet
    await insertEvaluation(db, 1, { 0: [5, 5, 5, 5], 1: [1, 1, 1, 1] }, {});
    expect(await status(insertEvaluation(db, 1, {}, {}))).toBe(409);
    expect(await status(spin(db, 1, 1, () => 0))).toBe(403);
    expect(await spin(db, 1, 0, () => 0)).toBe('A');
    expect(await status(spin(db, 1, 0, () => 0))).toBe(409);
    expect((await getState(db, 'family')).evals[1]!.tr).toEqual({ 0: 'A' });
  });
  it('reports an empty treat list and re-evaluation returns treats', async () => {
    await upsertSubmission(db, 2, 0, input, today, NOW);
    await insertEvaluation(db, 1, { 0: [5, 5, 5, 5], 1: [1, 1, 1, 1] }, {});
    await insertEvaluation(db, 2, { 0: [5, 5, 5, 5] }, {});
    await spin(db, 1, 0, () => 0);
    expect(await status(spin(db, 2, 0, () => 0))).toBe(409);
    await deleteEvaluation(db, 1);
    expect(await spin(db, 2, 0, () => 0)).toBe('A');
  });
});

describe('settings and usage', () => {
  it('sets the PIN once, then checks it', async () => {
    await setOrCheckPin(db, '1234');
    await setOrCheckPin(db, '1234');
    expect(await status(setOrCheckPin(db, '9999'))).toBe(403);
    expect((await getState(db, 'family')).settings.pinSet).toBe(true);
  });
  it('counts Gemini calls per day against the limit', async () => {
    expect(await countGeminiCall(db, '2026-12-10', 2)).toBe(true);
    expect(await countGeminiCall(db, '2026-12-10', 2)).toBe(true);
    expect(await countGeminiCall(db, '2026-12-10', 2)).toBe(false);
    expect(await countGeminiCall(db, '2026-12-11', 2)).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run server/repo/write.test.ts`
Expected: FAIL, cannot resolve `./submissions.js`.

- [ ] **Step 3: Write `server/repo/participants.ts`**

```ts
import { eq } from 'drizzle-orm';
import type { Q } from '../db/client.js';
import { participants } from '../db/schema.js';
import { HttpError } from '../http.js';

export type AddResult = 'added' | 'restored' | 'exists';

/** Ids are positions; a name that exists (any case) is restored instead of duplicated. */
export async function addParticipant(db: Q, name: string): Promise<AddResult> {
  const all = await db.select().from(participants);
  const same = all.find(p => p.name.toLowerCase() === name.toLowerCase());
  if (same) {
    if (!same.hidden) return 'exists';
    await db.update(participants).set({ hidden: false }).where(eq(participants.id, same.id));
    return 'restored';
  }
  const id = all.reduce((m, p) => Math.max(m, p.id + 1), 0);
  await db.insert(participants).values({ id, name });
  return 'added';
}

export async function updateParticipant(db: Q, id: number, patch: { name?: string; hidden?: boolean }): Promise<void> {
  const r = await db.update(participants).set(patch).where(eq(participants.id, id)).returning({ id: participants.id });
  if (!r.length) throw new HttpError(404, 'Dalyvis nerastas');
}
```

- [ ] **Step 4: Write `server/repo/settings.ts`**

```ts
import { and, eq, isNull } from 'drizzle-orm';
import type { Q } from '../db/client.js';
import { settings } from '../db/schema.js';
import { checkPin, hashPin } from '../auth.js';
import { HttpError } from '../http.js';
import { ensureSeed } from './seed.js';

export interface SettingsPatch { allUnlocked?: boolean; geminiModel?: string | null; imageModel?: string | null }

export async function updateSettings(db: Q, patch: SettingsPatch): Promise<void> {
  await ensureSeed(db);
  await db.update(settings).set(patch).where(eq(settings.id, 1));
}

/** The first PIN ever entered becomes the PIN; afterwards it must match. */
export async function setOrCheckPin(db: Q, pin: string): Promise<void> {
  await ensureSeed(db);
  const set = await db.update(settings).set({ pinHash: hashPin(pin) })
    .where(and(eq(settings.id, 1), isNull(settings.pinHash))).returning({ id: settings.id });
  if (set.length) return;
  const [st] = await db.select({ pinHash: settings.pinHash }).from(settings).where(eq(settings.id, 1));
  if (!st?.pinHash || !checkPin(pin, st.pinHash)) throw new HttpError(403, 'Neteisingas PIN');
}
```

- [ ] **Step 5: Write `server/repo/submissions.ts`**

```ts
import { and, eq } from 'drizzle-orm';
import { isOpen, type Today } from '../../src/domain/calendar.js';
import type { SubmissionContent } from '../../src/domain/types.js';
import type { Q } from '../db/client.js';
import { evaluations, participants, settings, submissions } from '../db/schema.js';
import { HttpError } from '../http.js';
import { ensureSeed } from './seed.js';

export interface SubmissionInput {
  link: string; what: string; prompt: string; bonus: boolean;
  /** undefined keeps the stored value, null clears it */
  html?: string | null; image?: string | null;
}

export async function upsertSubmission(db: Q, day: number, pid: number, input: SubmissionInput, today: Today, now: Date): Promise<void> {
  await ensureSeed(db);
  const [p] = await db.select().from(participants).where(eq(participants.id, pid));
  if (!p || p.hidden) throw new HttpError(404, 'Dalyvis nerastas');
  const [st] = await db.select({ allUnlocked: settings.allUnlocked }).from(settings).where(eq(settings.id, 1));
  if (!isOpen(day, today, !!st?.allUnlocked)) throw new HttpError(409, 'Diena dar užrakinta');
  const [ev] = await db.select({ day: evaluations.day }).from(evaluations).where(eq(evaluations.day, day));
  if (ev) throw new HttpError(409, 'Diena jau įvertinta');
  const { html, image, ...rest } = input;
  const content = { ...(html !== undefined ? { html } : {}), ...(image !== undefined ? { image } : {}) };
  await db.insert(submissions).values({ day, participantId: pid, ...rest, ...content, submittedAt: now })
    .onConflictDoUpdate({ target: [submissions.day, submissions.participantId], set: { ...rest, ...content, submittedAt: now } });
}

export async function getSubmissionContent(db: Q, day: number, pid: number): Promise<SubmissionContent> {
  const [r] = await db.select({ html: submissions.html, image: submissions.image }).from(submissions)
    .where(and(eq(submissions.day, day), eq(submissions.participantId, pid)));
  if (!r) throw new HttpError(404, 'Darbas nerastas');
  return r;
}
```

- [ ] **Step 6: Write `server/repo/evaluations.ts`**

```ts
import { eq } from 'drizzle-orm';
import { winners } from '../../src/domain/scoring.js';
import { pickTreat, treatsLeft } from '../../src/domain/treats.js';
import type { Db, Q } from '../db/client.js';
import { evaluations, treatAwards, treats } from '../db/schema.js';
import { HttpError } from '../http.js';
import { getState } from './state.js';

export async function insertEvaluation(db: Q, day: number, scores: Record<string, number[]>, bonus: Record<string, boolean>): Promise<void> {
  const r = await db.insert(evaluations).values({ day, scores, bonus }).onConflictDoNothing().returning({ day: evaluations.day });
  if (!r.length) throw new HttpError(409, 'Diena jau įvertinta');
}

/** Re-evaluating returns that day's treats to the list. */
export async function deleteEvaluation(db: Db, day: number): Promise<void> {
  await db.transaction(async tx => {
    await tx.delete(treatAwards).where(eq(treatAwards.day, day));
    await tx.delete(evaluations).where(eq(evaluations.day, day));
  });
}

/** Locks the treat rows so two devices spinning at once cannot hand out the same last unit. */
export async function spin(db: Db, day: number, pid: number, random: () => number): Promise<string> {
  return db.transaction(async tx => {
    await tx.select({ id: treats.id }).from(treats).for('update');
    const s = await getState(tx, 'family');
    const e = s.evals[day];
    if (!e) throw new HttpError(409, 'Diena dar neįvertinta');
    if (!winners(s, day).includes(pid)) throw new HttpError(403, 'Ratą suka tik dienos nugalėtojas');
    if (e.tr[pid]) throw new HttpError(409, 'Skanėstas jau laimėtas');
    const pick = pickTreat(treatsLeft(s.treats, s.evals), random);
    if (!pick) throw new HttpError(409, 'Skanėstų sąraše nieko neliko');
    await tx.insert(treatAwards).values({ day, participantId: pid, treatName: pick });
    return pick;
  });
}
```

- [ ] **Step 7: Write `server/repo/treats.ts`**

```ts
import type { Treat } from '../../src/domain/types.js';
import type { Db } from '../db/client.js';
import { treats } from '../db/schema.js';
import { ensureSeed } from './seed.js';

export async function replaceTreats(db: Db, list: Treat[]): Promise<void> {
  await ensureSeed(db);
  await db.transaction(async tx => {
    await tx.delete(treats);
    if (list.length) await tx.insert(treats).values(list.map((t, i) => ({ name: t.name, quantity: t.quantity, position: i })));
  });
}
```

- [ ] **Step 8: Write `server/repo/usage.ts`**

```ts
import { sql } from 'drizzle-orm';
import type { Q } from '../db/client.js';
import { geminiUsage } from '../db/schema.js';

/** Counts one call for the date; false once the day's limit is exceeded. */
export async function countGeminiCall(db: Q, isoDate: string, limit: number): Promise<boolean> {
  const [r] = await db.insert(geminiUsage).values({ day: isoDate, count: 1 })
    .onConflictDoUpdate({ target: geminiUsage.day, set: { count: sql`${geminiUsage.count} + 1` } })
    .returning({ count: geminiUsage.count });
  return (r?.count ?? Infinity) <= limit;
}
```

- [ ] **Step 9: Run tests**

Run: `npx vitest run server && npx tsc --noEmit`
Expected: all server tests pass (8 new); tsc exit 0. If `getState(tx, ...)` fails to type-check, the transaction type lacks one of `select|insert|update|delete` in `Q`; fix the `Q` definition, not the call.

- [ ] **Step 10: Commit**

```bash
git add server/repo
git commit -m "Add submissions, evaluations, wheel, participants, treats, settings and usage repository"
```

---

### Task 8: Legacy import

**Files:**
- Create: `server/repo/import.ts`
- Test: `server/repo/import.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// server/repo/import.test.ts
import { expect, it } from 'vitest';
import { testDb } from '../test/helpers.js';
import { getState } from './state.js';
import { importLegacy, LegacySchema } from './import.js';

const legacy = LegacySchema.parse({
  S: { names: ['Kajus', 'Austėja', 'Ruta'], off: [false, false, true], treats: [{ n: 'A', q: 2 }, { n: 'B', q: '1' }], all: true, pin: 'old' },
  SUB: { '1_0': { link: 'https://x.lt', what: 'w', prompt: 'p', bonus: true, at: 5000 }, '1_1': { what: 'g', html: '<i>h</i>', at: 6000 }, 'junk': {} },
  EV: { '1': { sc: [[5, 5, 5, 5], [1, 1, 1, 1], []], bon: [true, false, false], tr: ['A', null, null], at: 7000 } },
});

it('imports old localStorage data and is idempotent', async () => {
  const db = await testDb();
  expect(await importLegacy(db, legacy)).toEqual({ participants: 3, submissions: 2, evaluations: 1 });
  expect(await importLegacy(db, legacy)).toEqual({ participants: 0, submissions: 0, evaluations: 0 });
  const s = await getState(db, 'family');
  expect(s.participants.map(p => [p.name, p.hidden])).toEqual([['Kajus', false], ['Austėja', false], ['Ruta', true]]);
  expect(s.subs['1_0']).toMatchObject({ link: 'https://x.lt', bonus: true, at: 5000 });
  expect(s.subs['1_1']!.hasHtml).toBe(true);
  expect(s.evals[1]).toEqual({ sc: { 0: [5, 5, 5, 5], 1: [1, 1, 1, 1] }, bon: { 0: true }, tr: { 0: 'A' }, at: 7000 });
  expect(s.treats).toEqual([{ name: 'A', quantity: 2 }, { name: 'B', quantity: 1 }]);
  expect(s.settings.allUnlocked).toBe(true);
  expect(s.settings.pinSet).toBe(false);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run server/repo/import.test.ts`
Expected: FAIL, cannot resolve `./import.js`.

- [ ] **Step 3: Write `server/repo/import.ts`**

```ts
import { count, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { Db } from '../db/client.js';
import { evaluations, participants, settings, submissions, treatAwards, treats } from '../db/schema.js';
import { ensureSeed } from './seed.js';

export const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

const LegacySub = z.object({
  link: z.string().optional(), what: z.string().optional(), prompt: z.string().optional(), bonus: z.boolean().optional(),
  html: z.string().optional(), img: z.string().optional(), at: z.number().optional(),
});
const LegacyEval = z.object({
  sc: z.array(z.array(z.coerce.number()).nullable()).optional(),
  bon: z.array(z.boolean().nullable()).optional(),
  tr: z.array(z.string().nullable()).optional(),
  at: z.number().optional(),
});
/** Shape of the old `aiadv26c` localStorage value. The old PIN hash is ignored on purpose. */
export const LegacySchema = z.object({
  S: z.object({
    names: z.array(z.string()).default([]),
    off: z.array(z.boolean().nullable()).default([]),
    treats: z.array(z.object({ n: z.string(), q: z.coerce.number() })).optional(),
    all: z.boolean().optional(),
  }),
  SUB: z.record(z.string(), LegacySub).default({}),
  EV: z.record(z.string(), LegacyEval).default({}),
});
export type Legacy = z.infer<typeof LegacySchema>;
export interface ImportResult { participants: number; submissions: number; evaluations: number }

/** Inserts only what the database lacks, so pressing import twice changes nothing. */
export async function importLegacy(db: Db, L: Legacy): Promise<ImportResult> {
  await ensureSeed(db);
  return db.transaction(async tx => {
    const res: ImportResult = { participants: 0, submissions: 0, evaluations: 0 };
    for (const [id, name] of L.S.names.entries()) {
      const r = await tx.insert(participants).values({ id, name, hidden: !!L.S.off[id] }).onConflictDoNothing().returning({ id: participants.id });
      res.participants += r.length;
    }
    for (const [key, v] of Object.entries(L.SUB)) {
      const m = /^(\d+)_(\d+)$/.exec(key);
      if (!m) continue;
      const day = Number(m[1]), pid = Number(m[2]);
      if (day < 1 || day > 24 || pid >= L.S.names.length) continue;
      const r = await tx.insert(submissions).values({
        day, participantId: pid, link: v.link ?? '', what: v.what ?? '', prompt: v.prompt ?? '', bonus: !!v.bonus,
        html: v.html || null, image: v.img && IMAGE_RE.test(v.img) ? v.img : null, submittedAt: new Date(v.at ?? 0),
      }).onConflictDoNothing().returning({ day: submissions.day });
      res.submissions += r.length;
    }
    const [awarded] = await tx.select({ n: count() }).from(treatAwards);
    if (L.S.treats && !awarded?.n) {
      await tx.delete(treats);
      await tx.insert(treats).values(L.S.treats.map((t, i) => ({ name: t.n, quantity: Math.max(0, Math.trunc(t.q)), position: i })));
    }
    for (const [dayStr, e] of Object.entries(L.EV)) {
      const day = Number(dayStr);
      if (!Number.isInteger(day) || day < 1 || day > 24) continue;
      const scores: Record<string, number[]> = {}, bonus: Record<string, boolean> = {};
      (e.sc ?? []).forEach((a, k) => { if (a?.length) scores[k] = a; });
      (e.bon ?? []).forEach((b, k) => { if (b) bonus[k] = true; });
      const r = await tx.insert(evaluations).values({ day, scores, bonus, evaluatedAt: new Date(e.at ?? 0) }).onConflictDoNothing().returning({ day: evaluations.day });
      if (!r.length) continue;
      res.evaluations++;
      const aw = (e.tr ?? []).flatMap((t, k) => (t ? [{ day, participantId: k, treatName: t }] : []));
      if (aw.length) await tx.insert(treatAwards).values(aw).onConflictDoNothing();
    }
    if (L.S.all) await tx.update(settings).set({ allUnlocked: true }).where(eq(settings.id, 1));
    return res;
  });
}
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run server/repo/import.test.ts && npx tsc --noEmit`
Expected: 1 passed; tsc exit 0.

- [ ] **Step 5: Commit**

```bash
git add server/repo/import.ts server/repo/import.test.ts
git commit -m "Add idempotent import of old localStorage data"
```

---

### Task 9: Auth, calendar and admin handlers

**Files:**
- Create: `server/handlers/auth.ts`, `server/handlers/calendar.ts`, `server/handlers/admin.ts`
- Test: `server/handlers/handlers.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// server/handlers/handlers.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import type { Deps } from '../deps.js';
import { HttpError } from '../http.js';
import { cookiesFrom, req, testDb, testDeps } from '../test/helpers.js';
import { enterParent, leaveParent, login, logout } from './auth.js';
import { getSubmission, putEvaluation, putSubmission, removeEvaluation, spinWheel, state } from './calendar.js';
import { addParticipantH, importH, patchParticipant, patchSettings, putTreats } from './admin.js';

let deps: Deps, fam: string, par: string;

const run = async (p: Promise<Response>): Promise<{ status: number; body: any }> => {
  try { const r = await p; return { status: r.status, body: await r.json() }; }
  catch (e) { if (e instanceof HttpError) return { status: e.status, body: { error: e.message } }; throw e; }
};

beforeEach(async () => {
  deps = testDeps(await testDb());
  fam = cookiesFrom(await login(deps, req('POST', '/api/login', { password: 'eglute' })));
  par = `${fam}; ${cookiesFrom(await enterParent(deps, req('POST', '/api/parent', { pin: '1234' }, fam)))}`;
});

describe('auth', () => {
  it('rejects a wrong password and anonymous state reads', async () => {
    expect((await run(login(deps, req('POST', '/api/login', { password: 'x' })))).status).toBe(401);
    expect((await run(state(deps, req('GET', '/api/state')))).status).toBe(401);
  });
  it('requires the family cookie to enter parent mode and checks the PIN', async () => {
    expect((await run(enterParent(deps, req('POST', '/api/parent', { pin: '1234' })))).status).toBe(401);
    expect((await run(enterParent(deps, req('POST', '/api/parent', { pin: '0000' }, fam)))).status).toBe(403);
    expect((await run(enterParent(deps, req('POST', '/api/parent', { pin: '12' }, fam)))).status).toBe(400);
  });
  it('reports the role and clears cookies', async () => {
    expect((await run(state(deps, req('GET', '/api/state', undefined, fam)))).body.role).toBe('family');
    expect((await run(state(deps, req('GET', '/api/state', undefined, par)))).body.role).toBe('parent');
    expect((await leaveParent(deps, req('DELETE', '/api/parent', undefined, par))).headers.getSetCookie()[0]).toMatch(/^adv_parent=;/);
    expect((await logout(deps, req('POST', '/api/logout'))).headers.getSetCookie()).toHaveLength(2);
  });
});

describe('calendar flow', () => {
  beforeEach(async () => {
    await addParticipantH(deps, req('POST', '/api/participants', { name: 'Kajus' }, par));
    await addParticipantH(deps, req('POST', '/api/participants', { name: 'Austėja' }, par));
  });
  it('submits, evaluates, spins and re-evaluates', async () => {
    const sub = { link: '', what: 'w', prompt: 'p', bonus: false, html: '<p>1</p>' };
    expect((await run(putSubmission(deps, req('PUT', '/api/submissions/1/0', sub, fam)))).status).toBe(200);
    expect((await run(getSubmission(deps, req('GET', '/api/submissions/1/0', undefined, fam)))).body).toEqual({ html: '<p>1</p>', image: null });
    expect((await run(putEvaluation(deps, req('PUT', '/api/evaluations/1', { scores: { 0: [5, 5, 5, 5] }, bonus: {} }, fam)))).status).toBe(403);
    expect((await run(putEvaluation(deps, req('PUT', '/api/evaluations/1', { scores: { 0: [5, 5, 5, 6] }, bonus: {} }, par)))).status).toBe(400);
    expect((await run(putEvaluation(deps, req('PUT', '/api/evaluations/1', { scores: { 0: [5, 5, 5, 5] }, bonus: { 0: true } }, par)))).status).toBe(200);
    const spun = await run(spinWheel(deps, req('POST', '/api/spin', { day: 1, pid: 0 }, fam)));
    expect(spun.status).toBe(200);
    expect(typeof spun.body.treat).toBe('string');
    expect((await run(removeEvaluation(deps, req('DELETE', '/api/evaluations/1', undefined, par)))).status).toBe(200);
    expect((await run(state(deps, req('GET', '/api/state', undefined, fam)))).body.evals).toEqual({});
  });
  it('validates path parameters and bodies', async () => {
    expect((await run(putSubmission(deps, req('PUT', '/api/submissions/25/0', { link: '', what: '', prompt: '', bonus: false }, fam)))).status).toBe(404);
    expect((await run(putSubmission(deps, req('PUT', '/api/submissions/1/0', { what: 1 }, fam)))).status).toBe(400);
    expect((await run(putSubmission(deps, req('PUT', '/api/submissions/1/0', { link: '', what: '', prompt: '', bonus: false, image: 'javascript:x' }, fam)))).status).toBe(400);
  });
});

describe('admin', () => {
  it('manages participants, treats and settings as parent only', async () => {
    expect((await run(addParticipantH(deps, req('POST', '/api/participants', { name: 'Austėja' }, fam)))).status).toBe(403);
    expect((await run(addParticipantH(deps, req('POST', '/api/participants', { name: '  Austėja ' }, par)))).body).toEqual({ result: 'added', name: 'Austėja' });
    expect((await run(patchParticipant(deps, req('PATCH', '/api/participants/0', { hidden: true }, par)))).status).toBe(200);
    expect((await run(patchParticipant(deps, req('PATCH', '/api/participants/0', {}, par)))).status).toBe(400);
    expect((await run(putTreats(deps, req('PUT', '/api/treats', { treats: [{ name: 'A', quantity: 3 }] }, par)))).status).toBe(200);
    expect((await run(patchSettings(deps, req('PATCH', '/api/settings', { allUnlocked: true, geminiModel: 'models/g' }, par)))).status).toBe(200);
    const s = (await run(state(deps, req('GET', '/api/state', undefined, fam)))).body;
    expect(s.participants[0].hidden).toBe(true);
    expect(s.treats).toEqual([{ name: 'A', quantity: 3 }]);
    expect(s.settings).toMatchObject({ allUnlocked: true, geminiModel: 'models/g', geminiReady: true });
  });
  it('imports legacy data', async () => {
    const r = await run(importH(deps, req('POST', '/api/import', { S: { names: ['A'] }, SUB: {}, EV: {} }, par)));
    expect(r.body).toEqual({ participants: 1, submissions: 0, evaluations: 0 });
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run server/handlers`
Expected: FAIL, cannot resolve `./auth.js`.

- [ ] **Step 3: Write `server/handlers/auth.ts`**

```ts
import { z } from 'zod';
import { clearCookie, passwordMatches, requireRole, sessionCookie } from '../auth.js';
import type { Deps } from '../deps.js';
import { body, HttpError, json } from '../http.js';
import { setOrCheckPin } from '../repo/settings.js';

const Login = z.object({ password: z.string().max(200) });
const Pin = z.object({ pin: z.string().max(40) });

export async function login(deps: Deps, req: Request): Promise<Response> {
  const { password } = await body(req, Login);
  if (!passwordMatches(password, deps.env.familyPassword)) throw new HttpError(401, 'Neteisingas slaptažodis');
  return json({ ok: true }, 200, [sessionCookie('family', deps.env.sessionSecret, deps.now())]);
}

export async function logout(_deps: Deps, _req: Request): Promise<Response> {
  return json({ ok: true }, 200, [clearCookie('family'), clearCookie('parent')]);
}

export async function enterParent(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'family');
  const { pin } = await body(req, Pin);
  if (!/^\d{4,12}$/.test(pin)) throw new HttpError(400, 'PIN turi būti 4-12 skaitmenų');
  await setOrCheckPin(deps.db, pin);
  return json({ ok: true }, 200, [sessionCookie('parent', deps.env.sessionSecret, deps.now())]);
}

export async function leaveParent(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'family');
  return json({ ok: true }, 200, [clearCookie('parent')]);
}
```

- [ ] **Step 4: Write `server/handlers/calendar.ts`**

```ts
import { z } from 'zod';
import { vilniusToday } from '../../src/domain/calendar.js';
import { requireRole } from '../auth.js';
import type { Deps } from '../deps.js';
import { body, intSegment, json } from '../http.js';
import { deleteEvaluation, insertEvaluation, spin } from '../repo/evaluations.js';
import { IMAGE_RE } from '../repo/import.js';
import { getState } from '../repo/state.js';
import { getSubmissionContent, upsertSubmission } from '../repo/submissions.js';

const Day = z.number().int().min(1).max(24);
const Pid = z.number().int().min(0).max(999);
const SubmissionBody = z.object({
  link: z.string().max(2000), what: z.string().max(4000), prompt: z.string().max(4000), bonus: z.boolean(),
  html: z.string().max(200_000).nullable().optional(),
  image: z.string().max(1_500_000).regex(IMAGE_RE).nullable().optional(),
});
const PidKey = z.string().regex(/^\d+$/);
const EvaluationBody = z.object({
  scores: z.record(PidKey, z.array(z.number().int().min(1).max(5)).length(4)),
  bonus: z.record(PidKey, z.boolean()),
});
const SpinBody = z.object({ day: Day, pid: Pid });

export async function state(deps: Deps, req: Request): Promise<Response> {
  const role = requireRole(req, deps, 'family');
  return json(await getState(deps.db, role));
}

export async function getSubmission(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'family');
  return json(await getSubmissionContent(deps.db, intSegment(req, 1, 1, 24), intSegment(req, 2, 0, 999)));
}

export async function putSubmission(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'family');
  const day = intSegment(req, 1, 1, 24), pid = intSegment(req, 2, 0, 999);
  const input = await body(req, SubmissionBody);
  await upsertSubmission(deps.db, day, pid, input, vilniusToday(deps.now()), deps.now());
  return json({ ok: true });
}

export async function putEvaluation(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  const day = intSegment(req, 1, 1, 24);
  const { scores, bonus } = await body(req, EvaluationBody);
  await insertEvaluation(deps.db, day, scores, bonus);
  return json({ ok: true });
}

export async function removeEvaluation(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  await deleteEvaluation(deps.db, intSegment(req, 1, 1, 24));
  return json({ ok: true });
}

export async function spinWheel(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'family');
  const { day, pid } = await body(req, SpinBody);
  return json({ treat: await spin(deps.db, day, pid, deps.random) });
}
```

- [ ] **Step 5: Write `server/handlers/admin.ts`**

```ts
import { z } from 'zod';
import { requireRole } from '../auth.js';
import type { Deps } from '../deps.js';
import { body, intSegment, json } from '../http.js';
import { importLegacy, LegacySchema } from '../repo/import.js';
import { addParticipant, updateParticipant } from '../repo/participants.js';
import { updateSettings } from '../repo/settings.js';
import { replaceTreats } from '../repo/treats.js';

const Name = z.string().trim().min(1).max(24);
const AddBody = z.object({ name: Name });
const PatchBody = z.object({ name: Name.optional(), hidden: z.boolean().optional() })
  .refine(p => p.name !== undefined || p.hidden !== undefined);
const TreatsBody = z.object({ treats: z.array(z.object({ name: z.string().trim().min(1).max(80), quantity: z.number().int().min(0).max(99) })).max(60) });
const Model = z.string().max(200).nullable().optional();
const SettingsBody = z.object({ allUnlocked: z.boolean().optional(), geminiModel: Model, imageModel: Model })
  .refine(p => Object.keys(p).length > 0);

export async function addParticipantH(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  const { name } = await body(req, AddBody);
  return json({ result: await addParticipant(deps.db, name), name });
}

export async function patchParticipant(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  const id = intSegment(req, 1, 0, 999);
  await updateParticipant(deps.db, id, await body(req, PatchBody));
  return json({ ok: true });
}

export async function putTreats(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  await replaceTreats(deps.db, (await body(req, TreatsBody)).treats);
  return json({ ok: true });
}

export async function patchSettings(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  await updateSettings(deps.db, await body(req, SettingsBody));
  return json({ ok: true });
}

export async function importH(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  return json(await importLegacy(deps.db, await body(req, LegacySchema)));
}
```

- [ ] **Step 6: Run tests**

Run: `npx vitest run server && npx tsc --noEmit`
Expected: all pass (7 new); tsc exit 0.

- [ ] **Step 7: Commit**

```bash
git add server/handlers
git commit -m "Add auth, calendar and admin handlers"
```

---

### Task 10: Gemini proxy

**Files:**
- Create: `server/gemini.ts`, `server/handlers/gemini.ts`
- Test: `server/handlers/gemini.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// server/handlers/gemini.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import type { Deps } from '../deps.js';
import { HttpError } from '../http.js';
import { classifyModels } from '../gemini.js';
import { cookiesFrom, req, testDb, testDeps } from '../test/helpers.js';
import { enterParent, login } from './auth.js';
import { addParticipantH, patchSettings } from './admin.js';
import { chat, models } from './gemini.js';

let deps: Deps, fam: string, par: string, calls: { url: string; init: RequestInit }[];
const sse = 'data: {"candidates":[{"content":{"parts":[{"text":"Labas"}]}}]}\n\n';
const body = { day: 5, pid: 0, image: false, contents: [{ role: 'user', parts: [{ text: 'Sukurk' }] }] };

const status = async (p: Promise<Response>): Promise<number> => {
  try { return (await p).status; } catch (e) { if (e instanceof HttpError) return e.status; throw e; }
};

beforeEach(async () => {
  calls = [];
  const fake = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url.includes('/models?')) return new Response(JSON.stringify({ models: [
      { name: 'models/gemini-2.5-flash', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-2.5-flash-image', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/text-embedding', supportedGenerationMethods: ['embedContent'] },
    ] }));
    if (url.includes('quota')) return new Response('{}', { status: 429 });
    return new Response(sse, { headers: { 'content-type': 'text/event-stream' } });
  }) as unknown as typeof fetch;
  deps = testDeps(await testDb(), { fetch: fake });
  fam = cookiesFrom(await login(deps, req('POST', '/api/login', { password: 'eglute' })));
  par = `${fam}; ${cookiesFrom(await enterParent(deps, req('POST', '/api/parent', { pin: '1234' }, fam)))}`;
  await addParticipantH(deps, req('POST', '/api/participants', { name: 'Austėja' }, par));
});

describe('gemini', () => {
  it('classifies models like the old page did', () => {
    expect(classifyModels([
      { name: 'models/gemini-a', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-a-image', supportedGenerationMethods: ['generateContent'] },
      { name: 'models/gemini-tts', supportedGenerationMethods: ['generateContent'] },
    ])).toEqual({ text: ['models/gemini-a'], image: ['models/gemini-a-image'] });
  });
  it('lists models for the parent with the server key', async () => {
    expect(await status(models(deps, req('GET', '/api/gemini/models', undefined, fam)))).toBe(403);
    const r = await models(deps, req('GET', '/api/gemini/models', undefined, par));
    expect(await r.json()).toEqual({ text: ['models/gemini-2.5-flash'], image: ['models/gemini-2.5-flash-image'] });
    expect(new Headers(calls[0]!.init.headers).get('x-goog-api-key')).toBe('gk');
  });
  it('refuses chat until a model is chosen, then streams with the server prompt', async () => {
    expect(await status(chat(deps, req('POST', '/api/gemini', body, fam)))).toBe(409);
    await patchSettings(deps, req('PATCH', '/api/settings', { geminiModel: 'models/gemini-2.5-flash' }, par));
    const r = await chat(deps, req('POST', '/api/gemini', body, fam));
    expect(r.headers.get('content-type')).toBe('text/event-stream');
    expect(await r.text()).toBe(sse);
    const sent = JSON.parse(String(calls[0]!.init.body));
    expect(calls[0]!.url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse');
    expect(sent.systemInstruction.parts[0].text).toContain('dalyviu vardu Austėja');
    expect(sent.contents).toEqual(body.contents);
  });
  it('maps upstream 429 and enforces the daily limit', async () => {
    await patchSettings(deps, req('PATCH', '/api/settings', { geminiModel: 'models/quota' }, par));
    expect(await status(chat(deps, req('POST', '/api/gemini', body, fam)))).toBe(429);
    await patchSettings(deps, req('PATCH', '/api/settings', { geminiModel: 'models/ok' }, par));
    // the upstream-429 call above already counted as 1 of 2
    const limited = { ...deps, dailyLimit: 2 };
    expect(await status(chat(limited, req('POST', '/api/gemini', body, fam)))).toBe(200);
    expect(await status(chat(limited, req('POST', '/api/gemini', body, fam)))).toBe(429);
  });
});
```

The handler reads an optional `dailyLimit` from deps (default 200) so the limit is testable.

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run server/handlers/gemini.test.ts`
Expected: FAIL, cannot resolve `../gemini.js`.

- [ ] **Step 3: Write `server/gemini.ts`**

```ts
export const GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/';
export const DAILY_LIMIT = 200;

export interface ModelInfo { name: string; supportedGenerationMethods?: string[] }

/** Same filtering the old page used for its two model pickers. */
export function classifyModels(models: ModelInfo[]): { text: string[]; image: string[] } {
  const all = models.filter(m => (m.supportedGenerationMethods ?? []).includes('generateContent') && /gemini/i.test(m.name))
    .map(m => m.name).sort().reverse();
  return { text: all.filter(n => !/image|tts|audio|embedding|live/i.test(n)), image: all.filter(n => /image/i.test(n)) };
}

export function upstreamError(status: number, message: string): { status: number; error: string } {
  if (status === 429) return { status: 429, error: 'Pasiektas nemokamo plano limitas. Palaukite kelias minutes ir bandykite vėl.' };
  if (status === 400 || status === 403) return { status: 502, error: `Google nepriėmė užklausos. Tėti, patikrinkite modelį. ${message}`.trim() };
  return { status: 502, error: `Klaida ${status}. ${message}`.trim() };
}
```

- [ ] **Step 4: Write `server/handlers/gemini.ts`**

```ts
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { systemPrompt } from '../../src/content/prompts.js';
import { isoDateVilnius } from '../../src/domain/calendar.js';
import { requireRole } from '../auth.js';
import { participants, settings } from '../db/schema.js';
import type { Deps } from '../deps.js';
import { classifyModels, DAILY_LIMIT, GEMINI_API, upstreamError, type ModelInfo } from '../gemini.js';
import { body, HttpError, json } from '../http.js';
import { ensureSeed } from '../repo/seed.js';
import { countGeminiCall } from '../repo/usage.js';

const ChatBody = z.object({
  day: z.number().int().min(1).max(24),
  pid: z.number().int().min(0).max(999),
  image: z.boolean(),
  contents: z.array(z.object({
    role: z.enum(['user', 'model']),
    parts: z.array(z.object({ text: z.string().max(250_000) })).min(1).max(20),
  })).min(1).max(40),
});

async function upstreamMessage(r: Response): Promise<string> {
  try { return ((await r.json()) as { error?: { message?: string } }).error?.message ?? ''; } catch { return ''; }
}

export async function models(deps: Deps, req: Request): Promise<Response> {
  requireRole(req, deps, 'parent');
  const r = await deps.fetch(`${GEMINI_API}models?pageSize=200`, { headers: { 'x-goog-api-key': deps.env.geminiKey } });
  if (!r.ok) { const u = upstreamError(r.status, await upstreamMessage(r)); throw new HttpError(u.status, u.error); }
  return json(classifyModels(((await r.json()) as { models?: ModelInfo[] }).models ?? []));
}

export async function chat(deps: Deps & { dailyLimit?: number }, req: Request): Promise<Response> {
  requireRole(req, deps, 'family');
  const { day, pid, image, contents } = await body(req, ChatBody);
  await ensureSeed(deps.db);
  const [st] = await deps.db.select().from(settings).where(eq(settings.id, 1));
  const model = image ? st?.imageModel : st?.geminiModel;
  if (!model) throw new HttpError(409, image ? 'Paveikslėlių modelis nepasirinktas.' : 'AI dirbtuvės dar neįjungtos. Tėtis turi pasirinkti modelį tėvų režime.');
  const [p] = await deps.db.select().from(participants).where(eq(participants.id, pid));
  if (!p || p.hidden) throw new HttpError(404, 'Dalyvis nerastas');
  if (!(await countGeminiCall(deps.db, isoDateVilnius(deps.now()), deps.dailyLimit ?? DAILY_LIMIT)))
    throw new HttpError(429, 'Šiandienos AI limitas išnaudotas. Bandykite rytoj.');
  const r = await deps.fetch(`${GEMINI_API}${model}:streamGenerateContent?alt=sse`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': deps.env.geminiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(day, p.name) }] },
      contents,
      ...(image ? { generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } } : {}),
    }),
  });
  if (!r.ok || !r.body) { const u = upstreamError(r.status, await upstreamMessage(r)); throw new HttpError(u.status, u.error); }
  return new Response(r.body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run server && npx tsc --noEmit`
Expected: all pass (4 new); tsc exit 0.

- [ ] **Step 6: Commit**

```bash
git add server/gemini.ts server/handlers/gemini.ts server/handlers/gemini.test.ts
git commit -m "Add Gemini proxy with server-side key, prompt and daily limit"
```

---

### Task 11: Vercel Function entry points and config

**Files:**
- Create: every file under `api/`, `vercel.json`

- [ ] **Step 1: Write the entry points** (each file is the complete content shown)

```ts
// api/login.ts
import { route } from '../server/http.js';
import { login } from '../server/handlers/auth.js';
export const POST = route(login);
```
```ts
// api/logout.ts
import { route } from '../server/http.js';
import { logout } from '../server/handlers/auth.js';
export const POST = route(logout);
```
```ts
// api/parent.ts
import { route } from '../server/http.js';
import { enterParent, leaveParent } from '../server/handlers/auth.js';
export const POST = route(enterParent);
export const DELETE = route(leaveParent);
```
```ts
// api/state.ts
import { route } from '../server/http.js';
import { state } from '../server/handlers/calendar.js';
export const GET = route(state);
```
```ts
// api/submissions/[day]/[pid].ts
import { route } from '../../../server/http.js';
import { getSubmission, putSubmission } from '../../../server/handlers/calendar.js';
export const GET = route(getSubmission);
export const PUT = route(putSubmission);
```
```ts
// api/evaluations/[day].ts
import { route } from '../../server/http.js';
import { putEvaluation, removeEvaluation } from '../../server/handlers/calendar.js';
export const PUT = route(putEvaluation);
export const DELETE = route(removeEvaluation);
```
```ts
// api/spin.ts
import { route } from '../server/http.js';
import { spinWheel } from '../server/handlers/calendar.js';
export const POST = route(spinWheel);
```
```ts
// api/participants/index.ts
import { route } from '../../server/http.js';
import { addParticipantH } from '../../server/handlers/admin.js';
export const POST = route(addParticipantH);
```
```ts
// api/participants/[id].ts
import { route } from '../../server/http.js';
import { patchParticipant } from '../../server/handlers/admin.js';
export const PATCH = route(patchParticipant);
```
```ts
// api/treats.ts
import { route } from '../server/http.js';
import { putTreats } from '../server/handlers/admin.js';
export const PUT = route(putTreats);
```
```ts
// api/settings.ts
import { route } from '../server/http.js';
import { patchSettings } from '../server/handlers/admin.js';
export const PATCH = route(patchSettings);
```
```ts
// api/import.ts
import { route } from '../server/http.js';
import { importH } from '../server/handlers/admin.js';
export const POST = route(importH);
```
```ts
// api/gemini/index.ts
import { route } from '../../server/http.js';
import { chat } from '../../server/handlers/gemini.js';
export const POST = route(chat);
```
```ts
// api/gemini/models.ts
import { route } from '../../server/http.js';
import { models } from '../../server/handlers/gemini.js';
export const GET = route(models);
```

- [ ] **Step 2: Write `vercel.json`**

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run vercel-build",
  "outputDirectory": "dist",
  "functions": {
    "api/gemini/index.ts": { "maxDuration": 120 }
  }
}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npx eslint .`
Expected: exit 0 for both.

- [ ] **Step 4: Commit**

```bash
git add api vercel.json
git commit -m "Add Vercel Function entry points and project config"
```

---

### Task 12: Browser API client and store

**Files:**
- Create: `src/api/client.ts`, `src/store.ts`
- Test: `src/api/client.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
// src/api/client.test.ts
import { afterEach, expect, it, vi } from 'vitest';
import { api, ApiError } from './client.js';

afterEach(() => vi.unstubAllGlobals());

it('sends JSON and returns parsed data', async () => {
  const f = vi.fn(async () => new Response(JSON.stringify({ treat: 'A' })));
  vi.stubGlobal('fetch', f);
  expect(await api.spin(3, 1)).toEqual({ treat: 'A' });
  expect(f).toHaveBeenCalledWith('/api/spin', expect.objectContaining({ method: 'POST', body: JSON.stringify({ day: 3, pid: 1 }) }));
});

it('throws ApiError with the server message and status', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'Neteisingas PIN' }), { status: 403 })));
  await expect(api.enterParent('1')).rejects.toEqual(new ApiError(403, 'Neteisingas PIN'));
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/api`
Expected: FAIL, cannot resolve `./client.js`.

- [ ] **Step 3: Write `src/api/client.ts`**

```ts
import type { SubmissionContent, Treat } from '../domain/types.js';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function send(method: string, path: string, body?: unknown): Promise<Response> {
  const r = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) {
    let msg = `Klaida ${r.status}`;
    try { msg = ((await r.json()) as { error?: string }).error ?? msg; } catch { /* non-JSON error body: keep the status text */ }
    throw new ApiError(r.status, msg);
  }
  return r;
}

const call = async <T>(method: string, path: string, body?: unknown): Promise<T> => (await send(method, path, body)).json() as Promise<T>;

export interface SubmissionPayload { link: string; what: string; prompt: string; bonus: boolean; html?: string | null; image?: string | null }
export type AddResult = { result: 'added' | 'restored' | 'exists'; name: string };
export interface ChatRequest { day: number; pid: number; image: boolean; contents: { role: 'user' | 'model'; parts: { text: string }[] }[] }

export const api = {
  login: (password: string) => call<{ ok: true }>('POST', '/api/login', { password }),
  logout: () => call<{ ok: true }>('POST', '/api/logout'),
  enterParent: (pin: string) => call<{ ok: true }>('POST', '/api/parent', { pin }),
  leaveParent: () => call<{ ok: true }>('DELETE', '/api/parent'),
  /** Raw text so the store can skip re-rendering when nothing changed. */
  stateText: async (): Promise<string> => (await send('GET', '/api/state')).text(),
  getSubmission: (day: number, pid: number) => call<SubmissionContent>('GET', `/api/submissions/${day}/${pid}`),
  putSubmission: (day: number, pid: number, p: SubmissionPayload) => call<{ ok: true }>('PUT', `/api/submissions/${day}/${pid}`, p),
  putEvaluation: (day: number, scores: Record<number, number[]>, bonus: Record<number, boolean>) => call<{ ok: true }>('PUT', `/api/evaluations/${day}`, { scores, bonus }),
  deleteEvaluation: (day: number) => call<{ ok: true }>('DELETE', `/api/evaluations/${day}`),
  spin: (day: number, pid: number) => call<{ treat: string }>('POST', '/api/spin', { day, pid }),
  addParticipant: (name: string) => call<AddResult>('POST', '/api/participants', { name }),
  updateParticipant: (id: number, patch: { name?: string; hidden?: boolean }) => call<{ ok: true }>('PATCH', `/api/participants/${id}`, patch),
  putTreats: (treats: Treat[]) => call<{ ok: true }>('PUT', '/api/treats', { treats }),
  patchSettings: (p: { allUnlocked?: boolean; geminiModel?: string | null; imageModel?: string | null }) => call<{ ok: true }>('PATCH', '/api/settings', p),
  geminiModels: () => call<{ text: string[]; image: string[] }>('GET', '/api/gemini/models'),
  geminiStream: (req: ChatRequest) => send('POST', '/api/gemini', req),
  importLegacy: (data: unknown) => call<{ participants: number; submissions: number; evaluations: number }>('POST', '/api/import', data),
};

```

- [ ] **Step 4: Write `src/store.ts`**

```ts
import { api } from './api/client.js';
import type { CalendarState } from './domain/types.js';

let current: CalendarState | null = null;
let lastText = '';
const listeners = new Set<(s: CalendarState) => void>();

export function getState(): CalendarState {
  if (!current) throw new Error('State is not loaded yet');
  return current;
}

export const subscribe = (f: (s: CalendarState) => void): void => { listeners.add(f); };

/** Fetches state; listeners run only when the server's answer changed. */
export async function refresh(): Promise<void> {
  const text = await api.stateText();
  if (text === lastText) return;
  lastText = text;
  current = JSON.parse(text) as CalendarState;
  for (const f of listeners) f(current);
}

let timer = 0;

export function startPolling(onOk: () => void, onError: (e: unknown) => void): void {
  if (timer) return;
  const tick = (): void => { if (!document.hidden) refresh().then(onOk, onError); };
  timer = window.setInterval(tick, 10_000);
  window.addEventListener('focus', tick);
  document.addEventListener('visibilitychange', tick);
}
```

- [ ] **Step 5: Run tests**

Run: `npx vitest run src/api && npx tsc --noEmit`
Expected: 2 passed; tsc exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/api src/store.ts
git commit -m "Add browser API client and polling store"
```

---

### Task 13: Move markup, CSS and visual modules

**Files:**
- Modify: `index.html`
- Create: `src/styles.css`, `src/ui/legacy/elves.js`, `src/ui/legacy/ornament.js`, `src/ui/legacy/hero.js`, `src/ui/legacy/intro.js`, `src/ui/dom.ts`, `src/ui/status.ts`, `src/ui/view.ts`

- [ ] **Step 1: Extract CSS**

```bash
git show abcc2c2:index.html | sed -n 11,195p > src/styles.css
```
Append to `src/styles.css`:
```css
#login{z-index:30}
```

- [ ] **Step 2: Rewrite `index.html`**

Build it from the source:
```bash
git show abcc2c2:index.html > /tmp/old.html
{ sed -n 1,9p /tmp/old.html; sed -n 197,199p /tmp/old.html; sed -n 200,319p /tmp/old.html; echo '<script type="module" src="/src/main.ts"></script>'; echo '</body>'; echo '</html>'; } > index.html
```
Then edit `index.html`:

1. Directly after `<body>` insert the login screen:
```html
<div class="intro" id="login" hidden role="dialog" aria-modal="true" aria-labelledby="lt"><form class="istage" id="lform"><h2 id="lt">AI advento kalendorius</h2>
 <div class="bub"><p style="margin:0 0 10px">Įveskite šeimos slaptažodį. Šiame įrenginyje jo daugiau neprireiks iki sausio.</p>
  <div class="join"><input type="password" id="lpw" autocomplete="current-password" aria-label="Šeimos slaptažodis" placeholder="Šeimos slaptažodis"><button class="btn fill" type="submit">Prisijungti</button></div>
  <p class="jmsg" id="lmsg" aria-live="polite"></p></div></form></div>
```
2. Replace the AI block inside `#ptools` (old lines 258-263, from `<div class="f" ...><b ...>AI dirbtuvės (Google Gemini)</b>` to the `aimsg` paragraph) with:
```html
    <div class="f" style="display:grid;gap:6px;border-top:1px solid var(--line);padding-top:10px"><b style="font-size:15px">AI dirbtuvės (Google Gemini)</b>
     <p class="note" style="margin:0">Raktas saugomas serveryje. Čia tik pasirenkate modelius visiems.</p>
     <button class="btn" id="aichk" type="button">Gauti modelių sąrašą</button>
     <label class="f">Pokalbių ir kodo modelis<select id="aimod"></select></label>
     <label class="f">Paveikslėlių modelis<select id="aiimg"></select></label>
     <button class="btn fill" id="aisave" type="button">Išsaugoti AI nustatymus</button><p class="jmsg" id="aimsg" aria-live="polite"></p></div>
```
3. Replace the family-link block (old lines 264-266, `Šeimos nuoroda (bendri duomenys)` through the `fnew` button's closing `</div></div>`) with:
```html
    <div class="f" style="display:grid;gap:6px;border-top:1px solid var(--line);padding-top:10px" id="impbox" hidden><b style="font-size:15px">Seni šio įrenginio duomenys</b>
     <p class="note" style="margin:0">Šioje naršyklėje rasti ankstesnės versijos dalyviai, darbai ir vertinimai.</p>
     <button class="btn fill" id="imp" type="button">Perkelti šio įrenginio duomenis</button><p class="jmsg" id="impmsg" aria-live="polite"></p></div>
```
4. In the buttons row (old line 267) add after `pout`: `<button class="btn" id="fout">Atsijungti šiame įrenginyje</button>`.
5. In `#irankis`, replace the "Raktas" box (old line 278) with:
```html
  <div class="box"><span class="tag">Raktas</span><h3 style="margin-top:8px">Saugomas serveryje</h3><p>Gemini raktą tėtis vieną kartą įrašo svetainės nustatymuose. Vaikų įrenginiuose nieko nustatyti nereikia.</p></div>
```

- [ ] **Step 3: Move visual code verbatim into `src/ui/legacy/*.js`**

These files are copied as is (plain JS, not type-checked, excluded from lint) with only the imports/exports shown added.

```bash
git show abcc2c2:index.html > /tmp/old.html
# elves.js: SKIN, elfSvg, mini
{ echo "import { ELVES } from '../../content/story.js';"; sed -n 376,392p /tmp/old.html; echo 'export { elfSvg, mini };'; } > src/ui/legacy/elves.js
# ornament.js: KAB and the 3D drawing/loop (lines 397-442)
{ echo "/* 3D straw ornament: one part per evaluated day. Moved verbatim from the single-file version. */"; sed -n 397,442p /tmp/old.html; } > src/ui/legacy/ornament.js
# hero.js: SOD + chaos-to-order hero
{ echo "/* Chaos-to-order hero. Moved verbatim from the single-file version. */"; sed -n 393,396p /tmp/old.html; echo 'export function initHero(){'; sed -n 686,704p /tmp/old.html; echo '}'; } > src/ui/legacy/hero.js
# intro.js: elves intro
{ echo "import { ELVES, ename } from '../../content/story.js';"; echo "import { elfSvg } from './elves.js';"; echo "const esc=s=>String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));"; echo 'export function initIntro(crewText){'; sed -n 707,728p /tmp/old.html; echo '}'; } > src/ui/legacy/intro.js
```

Then make these exact edits:

- `ornament.js`: the IIFE at old lines 437-442 runs on import; wrap it: replace `(()=>{const svg=document.getElementById('sodas');` with `export function initOrnament(){(()=>{const svg=document.getElementById('sodas');` and the closing `})();` of that IIFE with `})()}`. Add at the end:
  ```js
  /** Rebuilds the ornament when the number of evaluated days changes. */
  export function renderOrnament(n){if(n!==KV.n){KV.n=n;kabBuild(n);kabDraw()}}
  ```
- `hero.js`: the copied block starts with `{const st=...` and ends with `...tog)}`; it stays inside `initHero` as is.
- `intro.js`: in the copied `L` function (old line 716) replace `ks().length?` with `crewText()?` and `esc(crew())` with `esc(crewText())`.

- [ ] **Step 4: Write `src/ui/dom.ts`, `src/ui/status.ts`, `src/ui/view.ts`**

```ts
// src/ui/dom.ts
export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function el<T extends HTMLElement = HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`#${id} is missing from the page`);
  return e as T;
}

export const reducedMotion = (): boolean => !!window.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
```

```ts
// src/ui/status.ts
import { ApiError } from '../api/client.js';
import { el } from './dom.js';

let authLost: () => void = () => {};
let roleLost: () => void = () => {};

export const setSync = (t: string): void => { el('sync').textContent = t; };
export const onAuthLost = (f: () => void): void => { authLost = f; };
export const onRoleLost = (f: () => void): void => { roleLost = f; };

/** One place that turns failures into what the family sees. */
export function report(e: unknown): void {
  if (e instanceof ApiError) {
    if (e.status === 401) return authLost();
    if (e.status === 403) roleLost();
    setSync(e.message);
    return;
  }
  setSync('Ryšys nutrūko, rodoma paskutinė kopija');
}
```

```ts
// src/ui/view.ts
/** Per-device UI state that is not part of the shared calendar. */
export const view = { cur: 0, editing: new Set<string>() };
```

- [ ] **Step 5: Verify**

Run: `npx tsc --noEmit && npx eslint .`
Expected: exit 0 (legacy JS is not checked; TS files compile).

- [ ] **Step 6: Commit**

```bash
git add index.html src/styles.css src/ui
git commit -m "Move markup, styles and visual modules out of the single file"
```

---

### Task 14: Header, treats and parent panel

**Files:**
- Create: `src/ui/header.ts`, `src/ui/treats.ts`, `src/ui/parent.ts`

- [ ] **Step 1: Write `src/ui/header.ts`**

```ts
import { CATS, DAYS } from '../content/days.js';
import { ELVES } from '../content/story.js';
import { isOpen, localToday, weekday, WEEKDAYS } from '../domain/calendar.js';
import { activeIds, crew, nameOf } from '../domain/participants.js';
import { stats, winners } from '../domain/scoring.js';
import { subKey, type CalendarState } from '../domain/types.js';
import { esc, el } from './dom.js';
import { mini } from './legacy/elves.js';
import { renderOrnament } from './legacy/ornament.js';

export function renderKids(s: CalendarState): void {
  const ids = activeIds(s), st = new Map(ids.map(k => [k, stats(s, k)]));
  const top = Math.max(0, ...[...st.values()].map(x => x.points));
  const leaders = ids.filter(k => st.get(k)!.points === top), lead = top > 0 && leaders.length === 1 ? leaders[0] : -1;
  el('kids').innerHTML = ids.map(k => { const x = st.get(k)!; return `<div class="kid${lead === k ? ' lead' : ''}"><div class="nm">${esc(nameOf(s, k))}${lead === k ? '<span class="lb">Pirmauja</span>' : ''}</div>
 <div class="nums"><div><b>${x.points}</b>taškai</div><div><b>${x.wins}</b>pergalės</div><div><b>${x.treats}</b>skanėstai</div></div></div>`; }).join('');
}

export function renderGrid(s: CalendarState): void {
  const now = new Date(), today = localToday(now);
  el('grid').innerHTML = DAYS.map((x, i) => {
    const d = i + 1, w = weekday(d), we = w === 0 || w === 6, win = winners(s, d);
    if (!isOpen(d, today, s.settings.allUnlocked))
      return `<button class="door lock${we ? ' we' : ''}" disabled aria-label="${d} diena, dar užrakinta"><span class="n">${d}</span><span class="c" style="color:#f3c9d0">${WEEKDAYS[w]}, gruodžio ${d}</span></button>`;
    const pips = activeIds(s).map(k => `<span class="pip${win.includes(k) ? ' w' : s.subs[subKey(d, k)] ? ' s' : ''}" title="${esc(nameOf(s, k))}">${esc(nameOf(s, k).charAt(0).toUpperCase())}</span>`).join('');
    return `<button class="door${today.month === 11 && today.date === d ? ' today' : ''}${we ? ' we' : ''}" data-d="${d}" aria-label="${d} diena: ${esc(x.t)}">
   <span class="st">${pips}</span><span class="n">${d}</span><span><span class="t">${esc(x.t)}</span>
   <span class="c"><i style="background:${CATS[x.c][1]}"></i>${CATS[x.c][0]} · ${x.m} min</span></span></button>`;
  }).join('');
}

export function renderStory(s: CalendarState): void {
  renderOrnament(Object.keys(s.evals).length);
  document.querySelectorAll<HTMLElement>('[data-crew]').forEach(b => { b.textContent = crew(s) || 'tave'; });
  el('who').textContent = activeIds(s).length ? `Kūrėjai: ${crew(s)}` : 'Dalyvius prideda tėtis tėvų režime.';
}

/** Static parts that never change after load. */
export function renderStatic(): void {
  el('legend').innerHTML = Object.values(CATS).map(c => `<span><i style="background:${c[1]}"></i>${c[0]}</span>`).join('') +
    '<span><i style="background:#e2a72a;border-radius:2px;height:5px;width:18px"></i>Savaitgalio projektas</span><span><i style="border:2px solid #6fd08f"></i>Pateikė</span><span><i style="background:#e2a72a"></i>Laimėjo</span>';
  el('cast').innerHTML = ELVES.map((e, i) => `<div class="box">${mini(i)}<div><b><span class="ai">AI</span>${esc(e.n)}</b><p class="note" style="margin:2px 0 0">${esc(e.t)}</p></div></div>`).join('');
}
```

TypeScript reads the exports of the legacy `.js` files directly (`allowJs`), so no declaration file is needed.

- [ ] **Step 2: Write `src/ui/treats.ts`**

```ts
import { api } from '../api/client.js';
import { treatsLeft } from '../domain/treats.js';
import type { CalendarState, Treat } from '../domain/types.js';
import { getState, refresh } from '../store.js';
import { esc, el } from './dom.js';
import { report } from './status.js';

/** Unsaved edits of the treat list; null when not editing. */
let draft: Treat[] | null = null;

function readRows(): Treat[] {
  return [...document.querySelectorAll<HTMLElement>('#trows .tr-row')].map(r => ({
    name: r.querySelector<HTMLInputElement>('[data-f=n]')!.value.trim(),
    quantity: Math.max(0, parseInt(r.querySelector<HTMLInputElement>('[data-f=q]')!.value, 10) || 0),
  })).filter(t => t.name);
}

export function renderTreats(s: CalendarState): void {
  const L = treatsLeft(s.treats, s.evals);
  el('ttab').querySelector('tbody')!.innerHTML = L.map(t => `<tr><td>${esc(t.name)}</td><td class="r">${t.quantity}</td><td class="r">${t.left}</td></tr>`).join('') +
    `<tr><td><b>Iš viso</b></td><td class="r"><b>${L.reduce((a, t) => a + t.quantity, 0)}</b></td><td class="r"><b>${L.reduce((a, t) => a + t.left, 0)}</b></td></tr>`;
  const parent = s.role === 'parent';
  el('tedit').hidden = !parent;
  if (!parent) { draft = null; return; }
  if (draft === null && el('trows').contains(document.activeElement)) return;
  el('trows').innerHTML = (draft ?? s.treats).map((t, i) => `<div class="tr-row"><input type="text" data-i="${i}" data-f="n" value="${esc(t.name)}" aria-label="Skanėstas"><input type="text" inputmode="numeric" data-i="${i}" data-f="q" value="${esc(t.quantity)}" aria-label="Kiekis"><button class="btn" data-del="${i}" aria-label="Pašalinti">×</button></div>`).join('');
}

export function initTreats(): void {
  el('trows').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-del]');
    if (!b) return;
    draft = readRows();
    draft.splice(Number(b.dataset.del), 1);
    renderTreats(getState());
  });
  el('tadd').addEventListener('click', () => { draft = [...readRows(), { name: 'Naujas skanėstas', quantity: 1 }]; renderTreats(getState()); });
  el('tsave').addEventListener('click', async e => {
    const b = e.currentTarget as HTMLButtonElement;
    try { await api.putTreats(readRows()); draft = null; await refresh(); b.textContent = 'Išsaugota'; } catch (err) { report(err); }
  });
}
```

- [ ] **Step 3: Write `src/ui/parent.ts`**

```ts
import { api } from '../api/client.js';
import { nameOf } from '../domain/participants.js';
import type { CalendarState } from '../domain/types.js';
import { getState, refresh } from '../store.js';
import { esc, el } from './dom.js';
import { report } from './status.js';

const LEGACY_KEY = 'aiadv26c';
const legacyData = (): string | null => { try { return localStorage.getItem(LEGACY_KEY); } catch { return null; } };

export function renderParent(s: CalendarState): void {
  const parent = s.role === 'parent';
  el('pform').style.display = parent ? 'none' : 'flex';
  const pt = el('ptools'); pt.hidden = !parent; pt.style.display = parent ? 'grid' : 'none';
  el('pmsg').textContent = parent ? 'Tėvų režimas įjungtas: galite vertinti darbus ir keisti skanėstų sąrašą.'
    : s.settings.pinSet ? 'Įveskite PIN, kad galėtumėte vertinti.' : 'Sukurkite PIN (bent 4 skaitmenys). Tai ne slaptažodis, nenaudokite tikro PIN kodo.';
  el('pgo').textContent = s.settings.pinSet ? 'Įjungti' : 'Sukurti PIN';
  el('smode').textContent = 'Darbai ir vertinimai sinchronizuojami tarp visų šeimos įrenginių.';
  if (!parent) return;
  if (!el('plist').contains(document.activeElement))
    el('plist').innerHTML = s.participants.map(p => `<div style="display:flex;gap:8px"><input type="text" data-pn="${p.id}" value="${esc(p.name)}" aria-label="Dalyvio vardas"${p.hidden ? ' disabled' : ''}><button class="btn" data-off="${p.id}">${p.hidden ? 'Grąžinti' : 'Slėpti'}</button></div>`).join('') || '<p class="note">Dar niekas neprisijungė.</p>';
  const mod = el<HTMLSelectElement>('aimod'), img = el<HTMLSelectElement>('aiimg');
  if (s.settings.geminiModel && !mod.options.length) {
    mod.innerHTML = `<option>${esc(s.settings.geminiModel)}</option>`;
    img.innerHTML = `<option value="">Nenaudoti</option>${s.settings.imageModel ? `<option selected>${esc(s.settings.imageModel)}</option>` : ''}`;
    el('aimsg').textContent = 'AI dirbtuvės įjungtos.';
  }
  el('unlock').textContent = s.settings.allUnlocked ? 'Rakinti pagal datą' : 'Atrakinti visas dureles';
  el('impbox').hidden = legacyData() === null;
}

async function act(f: () => Promise<unknown>): Promise<void> {
  try { await f(); await refresh(); } catch (e) { report(e); }
}

export function initParent(): void {
  el('pgo').addEventListener('click', () => {
    const pin = el<HTMLInputElement>('pin');
    void act(async () => { await api.enterParent(pin.value.trim()); pin.value = ''; });
  });
  el('pin').addEventListener('keydown', e => { if (e.key === 'Enter') el('pgo').click(); });
  el('pout').addEventListener('click', () => void act(() => api.leaveParent()));
  el('fout').addEventListener('click', () => void api.logout().then(() => location.reload(), report));
  el('nsave').addEventListener('click', () => void act(async () => {
    const s = getState();
    for (const i of document.querySelectorAll<HTMLInputElement>('[data-pn]')) {
      const id = Number(i.dataset.pn), name = i.value.trim();
      if (name && name !== nameOf(s, id)) await api.updateParticipant(id, { name });
    }
  }));
  el('plist').addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-off]');
    if (!b) return;
    const id = Number(b.dataset.off), p = getState().participants.find(x => x.id === id);
    if (p) void act(() => api.updateParticipant(id, { hidden: !p.hidden }));
  });
  el('join').addEventListener('submit', e => {
    e.preventDefault();
    const i = el<HTMLInputElement>('jn'), m = el('jmsg'), v = i.value.trim();
    if (!v) { m.textContent = 'Įrašyk vardą.'; return; }
    void act(async () => {
      const r = await api.addParticipant(v);
      m.textContent = r.result === 'added' ? `${r.name} pridėtas.` : r.result === 'restored' ? `${r.name} vėl dalyvauja.` : `${r.name} jau dalyvauja.`;
      i.value = '';
    });
  });
  el('aichk').addEventListener('click', async () => {
    const m = el('aimsg'), s = getState();
    m.textContent = 'Tikrinama...';
    try {
      const { text, image } = await api.geminiModels();
      const pick = s.settings.geminiModel && text.includes(s.settings.geminiModel) ? s.settings.geminiModel : (text.find(n => /flash/i.test(n) && !/lite/i.test(n)) ?? text[0] ?? '');
      el('aimod').innerHTML = text.map(n => `<option${n === pick ? ' selected' : ''}>${esc(n)}</option>`).join('');
      el('aiimg').innerHTML = '<option value="">Nenaudoti</option>' + image.map(n => `<option${n === s.settings.imageModel ? ' selected' : ''}>${esc(n)}</option>`).join('');
      m.textContent = `Rasta ${text.length} modelių. Pasirinkite ir išsaugokite.`;
    } catch (e) { report(e); m.textContent = 'Nepavyko gauti modelių sąrašo.'; }
  });
  el('aisave').addEventListener('click', () => {
    const model = el<HTMLSelectElement>('aimod').value, m = el('aimsg');
    if (!model) { m.textContent = 'Pirmiausia paspauskite „Gauti modelių sąrašą“.'; return; }
    void act(async () => { await api.patchSettings({ geminiModel: model, imageModel: el<HTMLSelectElement>('aiimg').value || null }); m.textContent = 'Išsaugota. AI dirbtuvės įjungtos.'; });
  });
  el('unlock').addEventListener('click', () => void act(() => api.patchSettings({ allUnlocked: !getState().settings.allUnlocked })));
  el('imp').addEventListener('click', () => {
    const raw = legacyData(), m = el('impmsg');
    if (raw === null) return;
    void act(async () => {
      const r = await api.importLegacy(JSON.parse(raw));
      localStorage.setItem(`${LEGACY_KEY}_imported`, raw);
      localStorage.removeItem(LEGACY_KEY);
      m.textContent = `Perkelta: ${r.participants} dalyviai, ${r.submissions} darbai, ${r.evaluations} vertinimai.`;
    });
  });
}
```

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npx eslint .`
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/ui
git commit -m "Port header, treats and parent panel to the API"
```

---

### Task 15: Day card and AI workshop

**Files:**
- Create: `src/ui/day-card.ts`, `src/ui/workshop.ts`

- [ ] **Step 1: Write `src/ui/workshop.ts`**

```ts
import { api, ApiError, type ChatRequest } from '../api/client.js';
import { DAYS } from '../content/days.js';
import { ST, ename } from '../content/story.js';
import { activeIds, nameOf } from '../domain/participants.js';
import { subKey } from '../domain/types.js';
import { getState, refresh } from '../store.js';
import { esc, el } from './dom.js';
import { report } from './status.js';
import { view } from './view.js';

interface Msg { r: 'user' | 'model' | 'edit'; t: string; img?: string }
const CHK = 'aiadv_chat';
let CH: Record<string, Msg[]> = {};
try { CH = JSON.parse(localStorage.getItem(CHK) ?? '{}') as Record<string, Msg[]>; } catch { CH = {}; }
const W = { who: null as number | null, busy: false, big: false, code: false };

/** Chat history is per device; drop the oldest conversations when storage is full. */
function saveCH(): void {
  for (;;) {
    try { localStorage.setItem(CHK, JSON.stringify(CH)); return; } catch {
      const keys = Object.keys(CH);
      if (keys.length < 2) return;
      delete CH[keys[0]!];
    }
  }
}

export const htmlOf = (t: string | undefined): string | null => {
  const m = [...String(t ?? '').matchAll(/```html\s*([\s\S]*?)```/gi)];
  if (m.length) return m[m.length - 1]![1]!.trim();
  const u = String(t ?? '').match(/```html\s*([\s\S]+)$/i);
  return u ? u[1]!.trim() : null;
};
export const safeImg = (u: string | undefined): string => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u ?? '') ? u! : '';
const wkey = (): string => `${view.cur}_${W.who}`;

function curHtml(): string | null {
  const h = CH[wkey()] ?? [];
  for (let i = h.length - 1; i >= 0; i--) { const x = htmlOf(h[i]!.t); if (x) return x; }
  return null;
}

function msgHtml(m: Msg, i: number): string {
  const s = getState();
  if (m.r === 'user') return `<div class="msg me"><b>${esc(nameOf(s, W.who!))}:</b> ${esc(m.t).replace(/\n/g, '<br>')}</div>`;
  if (m.r === 'edit') return '<div class="msg me"><span class="codechip">Kodą pakeitei ranka</span></div>';
  const body = String(m.t || '').replace(/```html[\s\S]*?(```|$)/gi, '\u0000').split('\u0000').map(x => esc(x.trim()).replace(/\n/g, '<br>')).join('<span class="codechip">Sukurtas puslapis: žiūrėk peržiūrą</span>');
  const im = safeImg(m.img);
  return `<div class="msg bot"><b>${ename(ST[view.cur - 1]![0])}:</b> ${body}${im ? `<img src="${im}" alt="AI sukurtas paveikslėlis"><button class="btn" data-subimg="${i}">Pateikti šį paveikslėlį</button>` : ''}</div>`;
}

export function renderWs(): void {
  const ws = document.getElementById('ws');
  if (!ws) return;
  const s = getState(), d = view.cur;
  if (!s.settings.geminiReady) { ws.innerHTML = '<p class="note" style="margin:0">AI dirbtuvės dar neįjungtos. Tėtis turi pasirinkti modelį tėvų režime (skiltis „Tėvams“).</p>'; return; }
  if (W.who !== null && !activeIds(s).includes(W.who)) W.who = null;
  const chips = `<div class="chips" role="group" aria-label="Kas kuria">${activeIds(s).map(k => `<button class="btn${W.who === k ? ' on' : ''}" data-who="${k}">${esc(nameOf(s, k))}</button>`).join('')}</div>`;
  if (W.who === null) { ws.innerHTML = `<h3>Kas dabar kuria?</h3>${chips}`; return; }
  const h = CH[wkey()] ?? [], code = curHtml(), done = !!s.evals[d];
  ws.className = 'ws' + (W.big ? ' big' : '');
  ws.innerHTML = `<h3>Kas dabar kuria?</h3>${chips}
  <div class="msgs" id="msgs">${h.length ? h.map(msgHtml).join('') : `<div class="msg bot"><b>${ename(ST[d - 1]![0])}:</b> Labas, ${esc(nameOf(s, W.who))}! Ką šiandien kuriame? Gali pradėti nuo dienos prompto.</div>`}</div>
  <textarea id="wq" placeholder="Rašyk AI elfui..." aria-label="Žinutė AI elfui"${W.busy ? ' disabled' : ''}></textarea>
  <div class="wrow"><button class="btn" data-wday="1">Įkelti dienos promptą</button>${s.settings.imageModel ? '<label class="wrow" style="font-weight:700;font-size:15px"><input type="checkbox" id="wimg" style="width:22px;height:22px">Piešti paveikslėlį</label>' : ''}<button class="btn fill" data-wsend="1"${W.busy ? ' disabled' : ''}>${W.busy ? 'Elfas galvoja...' : 'Siųsti'}</button>${h.length ? '<button class="btn" data-wclr="1">Pradėti iš naujo</button>' : ''}</div>
  ${code ? `<iframe class="pvf" id="pvf" sandbox="allow-scripts allow-modals" title="Peržiūra"></iframe>
  <div class="wrow"><button class="btn" data-wbig="1">${W.big ? 'Mažinti' : 'Didinti'}</button><button class="btn" data-wcode="1">${W.code ? 'Slėpti kodą' : 'Kodas'}</button>${done ? '<span class="note">Diena jau įvertinta</span>' : '<button class="btn fill" data-wsub="1">Pateikti šį darbą</button>'}</div>
  ${W.code ? '<textarea id="wsrc" spellcheck="false" aria-label="Kodas"></textarea><div class="wrow"><button class="btn fill" data-wrun="1">Paleisti pakeistą kodą</button></div>' : ''}` : ''}
  <p class="jmsg" id="wmsg" aria-live="polite"></p>`;
  if (code) { el<HTMLIFrameElement>('pvf').srcdoc = code; const src = document.getElementById('wsrc') as HTMLTextAreaElement | null; if (src) src.value = code; }
  const ms = el('msgs'); ms.scrollTop = ms.scrollHeight;
}

async function toJpeg(mime: string, b64: string): Promise<string> {
  const im = new Image(); im.src = `data:${mime};base64,${b64}`; await im.decode();
  const sc = Math.min(1, 640 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
  c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

/** The last 16 turns; older code versions are replaced so the request stays small. */
function contentsFor(h: Msg[]): ChatRequest['contents'] {
  const lastCode = h.map(m => !!htmlOf(m.t)).lastIndexOf(true);
  return h.slice(-16).map((m, i, a) => {
    const idx = h.length - a.length + i;
    let t = m.r === 'edit' ? `Aš pats ranka pakeičiau kodą. Dabartinė versija:\n\`\`\`html\n${htmlOf(m.t)}\n\`\`\`` : m.t;
    if (idx !== lastCode && htmlOf(t)) t = t.replace(/```html[\s\S]*?(```|$)/gi, '[ankstesnė kodo versija praleista]');
    return { role: m.r === 'model' ? 'model' as const : 'user' as const, parts: [{ text: t || '...' }] };
  }).reduce<ChatRequest['contents']>((acc, c) => { const l = acc[acc.length - 1]; if (l && l.role === c.role) l.parts.push(...c.parts); else acc.push(c); return acc; }, []);
}

async function wsSend(): Promise<void> {
  const q = el<HTMLTextAreaElement>('wq'), text = q.value.trim();
  if (!text || W.busy || W.who === null) return;
  const key = wkey(), d = view.cur, pid = W.who, image = !!(document.getElementById('wimg') as HTMLInputElement | null)?.checked;
  (CH[key] ??= []).push({ r: 'user', t: text });
  W.busy = true; renderWs();
  const ms = el('msgs'), live = document.createElement('div');
  live.className = 'msg bot'; live.innerHTML = `<b>${ename(ST[d - 1]![0])}:</b> <span>...</span>`; ms.append(live); ms.scrollTop = ms.scrollHeight;
  const span = live.querySelector('span')!;
  let out = '', pic: { mimeType?: string; data: string } | null = null;
  try {
    const r = await api.geminiStream({ day: d, pid, image, contents: contentsFor(CH[key]!) });
    const rd = r.body!.getReader(), dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        let j: { candidates?: { content?: { parts?: { text?: string; inlineData?: { mimeType?: string; data: string } }[] } }[] };
        try { j = JSON.parse(line.slice(5)); } catch { continue; }
        for (const pt of j.candidates?.[0]?.content?.parts ?? []) { if (pt.text) out += pt.text; if (pt.inlineData?.data) pic = pt.inlineData; }
        const openCode = /```html/i.test(out) && !/```html[\s\S]*?```/i.test(out.slice(out.search(/```html/i)));
        const vis = out.replace(/```html[\s\S]*?(```|$)/gi, ' [kodas] ');
        span.textContent = openCode ? `${vis} Elfas rašo kodą... ${out.split('\n').length} eil.` : vis;
        ms.scrollTop = ms.scrollHeight;
      }
    }
    if (!out && !pic) throw new Error('AI atsakymas tuščias. Pabandyk perrašyti žinutę.');
    const m: Msg = { r: 'model', t: out };
    if (pic) m.img = await toJpeg(pic.mimeType ?? 'image/png', pic.data);
    CH[key]!.push(m); saveCH(); W.busy = false; renderWs();
  } catch (e) {
    W.busy = false; CH[key]!.pop(); renderWs();
    el<HTMLTextAreaElement>('wq').value = text;
    if (e instanceof ApiError && e.status === 401) { report(e); return; }
    el('wmsg').textContent = e instanceof Error && e.message ? e.message : 'Nepavyko susisiekti su AI.';
  }
}

async function wsSubmit(extra: { html: string | null; image: string | null }): Promise<void> {
  const s = getState(), d = view.cur, k = W.who!, wm = el('wmsg');
  if (s.evals[d]) { wm.textContent = 'Diena jau įvertinta.'; return; }
  if ((extra.html?.length ?? 0) > 200_000) { wm.textContent = 'Darbas per didelis išsaugoti. Paprašyk elfo jį sutrumpinti.'; return; }
  const prev = s.subs[subKey(d, k)], lastQ = [...(CH[wkey()] ?? [])].reverse().find(m => m.r === 'user');
  try {
    await api.putSubmission(d, k, { link: prev?.link ?? '', what: prev?.what || 'Sukurta AI dirbtuvėse', prompt: (lastQ?.t ?? prev?.prompt ?? '').slice(0, 400), bonus: !!prev?.bonus, ...extra });
    await refresh();
    el('wmsg').textContent = `Pateikta! ${nameOf(s, k)} darbas laukia vertinimo.`;
  } catch (e) { report(e); }
}

/** Handles workshop buttons inside the day card; true when the click was the workshop's. */
export function handleWorkshopClick(t: HTMLElement): boolean {
  const ds = t.dataset;
  if (ds.who) { W.who = Number(ds.who); W.code = false; renderWs(); return true; }
  if (ds.wday) { const q = el<HTMLTextAreaElement>('wq'); q.value = DAYS[view.cur - 1]!.p; q.focus(); return true; }
  if (ds.wsend) { void wsSend(); return true; }
  if (ds.wclr) { if (ds.sure) { delete CH[wkey()]; saveCH(); renderWs(); } else { ds.sure = '1'; t.textContent = 'Tikrai ištrinti pokalbį?'; } return true; }
  if (ds.wbig) { W.big = !W.big; renderWs(); return true; }
  if (ds.wcode) { W.code = !W.code; renderWs(); return true; }
  if (ds.wrun) { (CH[wkey()] ??= []).push({ r: 'edit', t: '```html\n' + el<HTMLTextAreaElement>('wsrc').value + '\n```' }); saveCH(); renderWs(); return true; }
  if (ds.wsub) { void wsSubmit({ html: curHtml(), image: null }); return true; }
  if (ds.subimg) { const m = CH[wkey()]![Number(ds.subimg)]!; void wsSubmit({ image: safeImg(m.img) || null, html: null }); return true; }
  return false;
}

export function handleWorkshopKey(e: KeyboardEvent): void {
  if ((e.target as HTMLElement).id === 'wq' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void wsSend(); }
}

/** True while a reply is streaming, so polling does not rebuild the card mid-answer. */
export const workshopBusy = (): boolean => W.busy;
```

- [ ] **Step 2: Write `src/ui/day-card.ts`**

```ts
import { api } from '../api/client.js';
import { CATS, CR, DAYS } from '../content/days.js';
import { ST, ename } from '../content/story.js';
import { isOpen, localToday, weekday, WEEKDAYS } from '../domain/calendar.js';
import { activeIds, nameOf } from '../domain/participants.js';
import { score, winners } from '../domain/scoring.js';
import { treatsLeft } from '../domain/treats.js';
import { subKey, type CalendarState } from '../domain/types.js';
import { getState, refresh } from '../store.js';
import { esc, el, reducedMotion } from './dom.js';
import { mini } from './legacy/elves.js';
import { report } from './status.js';
import { view } from './view.js';
import { handleWorkshopClick, handleWorkshopKey, renderWs, safeImg, workshopBusy } from './workshop.js';

const opened = (s: CalendarState, d: number): boolean => isOpen(d, localToday(new Date()), s.settings.allUnlocked);

function subBox(s: CalendarState, d: number, k: number): string {
  const key = subKey(d, k), sub = s.subs[key], e = s.evals[d];
  if (!sub || view.editing.has(key)) return `<div class="box"><h3>${esc(nameOf(s, k))}</h3>
  <label class="f">Nuoroda į darbą (jei yra)<input type="url" id="l${k}" value="${esc(sub?.link)}" placeholder="https://..."></label>
  <label class="f">Ką sukūriau<textarea id="w${k}">${esc(sub?.what)}</textarea></label>
  <label class="f">Mano geriausias promptas<textarea id="q${k}">${esc(sub?.prompt)}</textarea></label>
  <label style="display:flex;gap:10px;align-items:center;font-weight:700;font-size:15px"><input type="checkbox" id="b${k}" style="width:22px;height:22px"${sub?.bonus ? ' checked' : ''}>Atlikau premijinę užduotį</label>
  <button class="btn fill" data-sub="${k}">Pateikti vertinimui</button></div>`;
  const t = new Date(sub.at), reveal = !!e || s.role === 'parent', link = /^https:\/\//.test(sub.link) ? sub.link : '';
  return `<div class="box"><h3>${esc(nameOf(s, k))}</h3><p class="ok" style="margin:0">Pateikta ${t.toLocaleDateString('lt-LT', { month: 'short', day: 'numeric' })} ${t.toLocaleTimeString('lt-LT', { hour: '2-digit', minute: '2-digit' })}${sub.bonus ? ' · su premija' : ''}</p>
  ${reveal ? `${link ? `<a href="${esc(link)}" target="_blank" rel="noopener">Atidaryti darbą</a>` : ''}${sub.hasHtml || sub.hasImage ? `<button class="btn" data-view="${k}">Peržiūrėti darbą</button>` : ''}<p style="margin:0">${esc(sub.what)}</p>${sub.prompt ? `<p class="note" style="margin:0">Promptas: ${esc(sub.prompt)}</p>` : ''}` : '<p class="note" style="margin:0">Darbas paslėptas iki vertinimo.</p>'}
  ${e ? '' : `<button class="btn" data-edit="${k}">Taisyti</button>`}</div>`;
}

function evalBox(s: CalendarState, d: number): string {
  const e = s.evals[d], ids = activeIds(s), has = ids.filter(k => s.subs[subKey(d, k)]), day = DAYS[d - 1]!;
  const nm = (k: number): string => nameOf(s, k);
  if (e) {
    const w = winners(s, d), L = treatsLeft(s.treats, s.evals).filter(t => t.left > 0);
    return `<div class="win"><div class="big">${w.length ? (w.length > 1 ? (day.team ? 'Komanda laimėjo!' : 'Lygiosios! Laimi ' + w.map(nm).map(esc).join(' ir ')) : 'Dienos nugalėtojas: ' + esc(nm(w[0]!))) : 'Šiandien nugalėtojo nėra'}</div>
   <div>${ids.map(k => `${esc(nm(k))}: <b>${score(s, d, k)}</b> tšk.`).join(' · ')}${day.dbl ? ' (dvigubi)' : ''}</div>
   ${w.map(k => e.tr[k] ? `<div>${esc(nm(k))} laimėjo: <b>${esc(e.tr[k])}</b></div>` : `<div style="display:grid;gap:6px;justify-items:center"><div class="wheel" id="wh${k}" aria-live="polite"></div><button class="btn" style="background:#2a0c12;color:#fff;border-color:#2a0c12" data-spin="${k}"${L.length ? '' : ' disabled'}>${esc(nm(k))}: sukti skanėstų ratą</button>${L.length ? '' : '<span>Skanėstų sąraše nieko neliko. Tėvai, papildykite!</span>'}</div>`).join('')}
   ${s.role === 'parent' ? '<button class="btn" data-reeval="1">Vertinti iš naujo</button>' : ''}</div>`;
  }
  if (s.role !== 'parent') return `<p class="note" style="margin:0">${has.length < ids.length ? `Pateikė ${has.length} iš ${ids.length}. ` : 'Visi pateikė. '}Vertina tėvai tėvų režime.</p>`;
  if (!has.length) return '<p class="note" style="margin:0">Dar niekas nepateikė darbo.</p>';
  return `<div class="box" style="display:grid;gap:14px"><h3>Vertinimas</h3><div class="two">${ids.map(k => s.subs[subKey(d, k)] ? `<div style="display:grid;gap:8px"><b>${esc(nm(k))}</b>
  ${CR.map((c, i) => `<label class="crit">${c}<select data-k="${k}" data-c="${i}">${[1, 2, 3, 4, 5].map(v => `<option${v === 3 ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`).join('')}
  <label style="display:flex;gap:10px;align-items:center;font-size:15px"><input type="checkbox" data-bon="${k}" style="width:22px;height:22px"${s.subs[subKey(d, k)]!.bonus ? ' checked' : ''}>Premija +2</label></div>` : `<div><b>${esc(nm(k))}</b><p class="note">Nepateikė - 0 taškų.</p></div>`).join('')}</div>
  <button class="btn fill" data-done="1">Paskelbti dienos nugalėtoją</button></div>`;
}

export function show(d: number, keep = false): void {
  const s = getState(), ov = el('ov'), card = el('card');
  if (keep && card.dataset.d === String(d) && document.getElementById('subs')) {
    el('subs').innerHTML = activeIds(s).map(k => subBox(s, d, k)).join('');
    el('res').innerHTML = evalBox(s, d);
    return;
  }
  view.cur = d; card.dataset.d = String(d);
  const x = DAYS[d - 1]!, sc = keep ? ov.scrollTop : 0;
  card.innerHTML = `<div class="ch"><button class="btn x" id="cx" aria-label="Uždaryti">×</button>
  <span class="tag" style="justify-self:start">${CATS[x.c][0]}${x.team ? ' · visi laimi kartu' : ''}${x.dbl ? ' · dvigubi taškai' : ''}</span><h2 id="dt" style="margin:0">${d}. ${esc(x.t)}</h2>
  <div class="meta"><span>${WEEKDAYS[weekday(d)]}, gruodžio ${d}</span><span>apie ${x.m} min.</span><span>Išmoksi: ${esc(x.l)}</span></div></div>
  <div class="cb"><div class="quote">${mini(ST[d - 1]![0])}<p><b>${ename(ST[d - 1]![0])}:</b> „${esc(ST[d - 1]![1])}“</p></div><p style="margin:0">${esc(x.s)}</p>
  <p class="sec">Užduotis visiems</p><p class="task">${esc(x.k)}</p>
  <p style="margin:0"><b>Premija (+2 taškai):</b> ${esc(x.b)}</p>
  <div class="prompt"><p><b>Pavyzdinis promptas</b> (pradėk nuo jo, tada keisk savaip):</p><p id="pt">${esc(x.p)}</p><button class="btn" id="cp">Kopijuoti</button></div>
  <p class="sec">AI dirbtuvės</p><div class="ws" id="ws"></div>
  <p class="sec">Pateikimai</p><div class="two" id="subs">${activeIds(s).map(k => subBox(s, d, k)).join('')}</div>
  <p class="sec">Rezultatas</p><div id="res">${evalBox(s, d)}</div>
  <div class="foot"><button class="btn" id="pv"${d < 2 || !opened(s, d - 1) ? ' disabled' : ''}>Ankstesnė diena</button><button class="btn fill" id="nx"${d > 23 || !opened(s, d + 1) ? ' disabled' : ''}>Kita diena</button></div></div>`;
  if (!ov.classList.contains('on')) { ov.classList.add('on'); document.body.style.overflow = 'hidden'; el('cx').focus(); }
  renderWs(); ov.scrollTop = sc;
}

/** Called after every state change; leaves the card alone while someone is typing in it or an answer streams. */
export function refreshCard(): void {
  if (!el('ov').classList.contains('on')) return;
  const a = document.activeElement;
  if (workshopBusy() || (a && el('card').contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
  show(view.cur, true);
}

function close(): void {
  el('ov').classList.remove('on'); document.body.style.overflow = '';
  el('grid').querySelector<HTMLElement>(`[data-d="${view.cur}"]`)?.focus();
}

async function spinAnimation(d: number, k: number, button: HTMLButtonElement): Promise<void> {
  const s = getState(), names = treatsLeft(s.treats, s.evals).filter(t => t.left > 0).map(t => t.name), wh = el(`wh${k}`);
  button.disabled = true;
  try {
    const { treat } = await api.spin(d, k);
    const steps = reducedMotion() ? 1 : 22;
    for (let i = 0; i < steps; i++) {
      wh.textContent = i < steps - 1 ? names[i % names.length]! : treat;
      await new Promise(r => setTimeout(r, 40 + i * i * 0.6));
    }
    await new Promise(r => setTimeout(r, 900));
    await refresh();
  } catch (e) { button.disabled = false; report(e); }
}

async function onCardClick(t: HTMLElement): Promise<void> {
  const d = view.cur, s = getState();
  if (t.id === 'cx') return close();
  if (t.id === 'pv') return show(d - 1);
  if (t.id === 'nx') return show(d + 1);
  if (t.id === 'cp') {
    navigator.clipboard.writeText(DAYS[d - 1]!.p).then(() => { t.textContent = 'Nukopijuota'; }, () => {
      const r = document.createRange(); r.selectNodeContents(el('pt')); const sel = getSelection()!; sel.removeAllRanges(); sel.addRange(r); t.textContent = 'Pažymėta, spausk Ctrl+C';
    });
    return;
  }
  if (handleWorkshopClick(t)) return;
  const ds = t.dataset;
  if (ds.view) {
    const box = t.closest('.box')!, open = box.querySelector('.vw');
    if (open) { open.remove(); return; }
    const c = await api.getSubmission(d, Number(ds.view));
    if (c.html) { const f = document.createElement('iframe'); f.className = 'vw'; f.setAttribute('sandbox', 'allow-scripts allow-modals'); f.title = 'Darbo peržiūra'; f.srcdoc = c.html; t.after(f); }
    else if (safeImg(c.image ?? undefined)) { const im = document.createElement('img'); im.className = 'vw'; im.alt = 'Pateiktas paveikslėlis'; im.src = safeImg(c.image ?? undefined); t.after(im); }
    return;
  }
  if (ds.sub) {
    const k = Number(ds.sub), v = (id: string): string => el<HTMLInputElement>(id + k).value.trim();
    if (!v('l') && !v('w')) { t.textContent = 'Įrašyk nuorodą arba ką sukūrei'; return; }
    await api.putSubmission(d, k, { link: v('l'), what: v('w'), prompt: v('q'), bonus: el<HTMLInputElement>('b' + k).checked });
    view.editing.delete(subKey(d, k));
    (document.activeElement as HTMLElement | null)?.blur();
    await refresh(); show(d, true);
    return;
  }
  if (ds.edit) { view.editing.add(subKey(d, Number(ds.edit))); show(d, true); return; }
  if (ds.done) {
    const scores: Record<number, number[]> = {}, bonus: Record<number, boolean> = {};
    el('card').querySelectorAll<HTMLSelectElement>('select[data-k]').forEach(x => { (scores[Number(x.dataset.k)] ??= [])[Number(x.dataset.c)] = Number(x.value); });
    el('card').querySelectorAll<HTMLInputElement>('[data-bon]').forEach(c => { if (c.checked) bonus[Number(c.dataset.bon)] = true; });
    await api.putEvaluation(d, scores, bonus);
    await refresh();
    return;
  }
  if (ds.reeval) {
    if (ds.sure) { await api.deleteEvaluation(d); await refresh(); } else { ds.sure = '1'; t.textContent = 'Tikrai? Skanėstai bus grąžinti į sąrašą'; }
    return;
  }
  if (ds.spin && s.evals[d]) await spinAnimation(d, Number(ds.spin), t as HTMLButtonElement);
}

export function initDayCard(): void {
  const ov = el('ov'), card = el('card');
  el('grid').addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('.door[data-d]'); if (b) show(Number(b.dataset.d)); });
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  card.addEventListener('click', e => {
    const t = (e.target as HTMLElement).closest<HTMLElement>('button,a');
    if (!t || t.tagName === 'A') return;
    onCardClick(t).catch(report);
  });
  card.addEventListener('keydown', handleWorkshopKey);
  document.addEventListener('keydown', e => {
    if (!ov.classList.contains('on')) return;
    if (e.key === 'Escape') close();
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName ?? '')) return;
    const s = getState();
    if (e.key === 'ArrowRight' && view.cur < 24 && opened(s, view.cur + 1)) show(view.cur + 1);
    if (e.key === 'ArrowLeft' && view.cur > 1 && opened(s, view.cur - 1)) show(view.cur - 1);
  });
}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npx eslint .`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add src/ui
git commit -m "Port day card and AI workshop to the API"
```

---

### Task 16: Login and bootstrap

**Files:**
- Create: `src/ui/login.ts`, `src/main.ts`

- [ ] **Step 1: Write `src/ui/login.ts`**

```ts
import { api, ApiError } from '../api/client.js';
import { el } from './dom.js';

export function showLogin(onDone: () => void): void {
  const box = el('login'), form = el<HTMLFormElement>('lform'), pw = el<HTMLInputElement>('lpw'), msg = el('lmsg');
  box.hidden = false;
  pw.focus();
  form.onsubmit = async e => {
    e.preventDefault();
    msg.textContent = '';
    try {
      await api.login(pw.value);
      pw.value = '';
      box.hidden = true;
      onDone();
    } catch (err) {
      msg.textContent = err instanceof ApiError ? err.message : 'Nėra ryšio. Bandykite dar kartą.';
    }
  };
}
```

- [ ] **Step 2: Write `src/main.ts`**

```ts
import './styles.css';
import { crew } from './domain/participants.js';
import type { CalendarState } from './domain/types.js';
import { getState, refresh, startPolling, subscribe } from './store.js';
import { refreshCard, initDayCard } from './ui/day-card.js';
import { renderGrid, renderKids, renderStatic, renderStory } from './ui/header.js';
import { initHero } from './ui/legacy/hero.js';
import { initIntro } from './ui/legacy/intro.js';
import { initOrnament } from './ui/legacy/ornament.js';
import { showLogin } from './ui/login.js';
import { initParent, renderParent } from './ui/parent.js';
import { onAuthLost, onRoleLost, report, setSync } from './ui/status.js';
import { initTreats, renderTreats } from './ui/treats.js';

function renderAll(s: CalendarState): void {
  renderStory(s); renderKids(s); renderGrid(s); renderTreats(s); renderParent(s); refreshCard();
}

let loaded = false;
const crewText = (): string => (loaded ? crew(getState()) : '');

async function connect(): Promise<void> {
  setSync('Jungiamasi...');
  try {
    await refresh();
    loaded = true;
    setSync('Sinchronizuota');
    startPolling(() => setSync('Sinchronizuota'), report);
  } catch (e) { report(e); }
}

onAuthLost(() => showLogin(() => void connect()));
onRoleLost(() => void refresh().catch(report));
subscribe(renderAll);
renderStatic();
initOrnament();
initHero();
initIntro(crewText);
initDayCard();
initParent();
initTreats();
void connect();
```

- [ ] **Step 3: Verify build**

Run: `npm run build && npx eslint .`
Expected: `tsc` passes, `vite build` writes `dist/index.html` and `dist/assets/*.js|css`; eslint exit 0.

- [ ] **Step 4: Commit**

```bash
git add src/ui/login.ts src/main.ts
git commit -m "Add family password screen and app bootstrap"
```

---

### Task 17: End-to-end check against a local server

The real stack needs Neon; this check uses a tiny local server that mounts the same handlers on PGlite, so the browser code is exercised without cloud accounts.

**Files:**
- Create: `scripts/local-server.ts`, `scripts/e2e.mjs`
- Modify: `package.json` (add `"local": "tsx scripts/local-server.ts"`), install `tsx` and `playwright` as dev dependencies

- [ ] **Step 1: Install**

Run: `npm i -D tsx playwright && npx playwright install chromium`
Expected: installs succeed.

- [ ] **Step 2: Write `scripts/local-server.ts`**

```ts
/* Local stand-in for Vercel: serves dist/ and routes /api/* to the same handlers on an in-memory PGlite database. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { testDb, testDeps } from '../server/test/helpers.js';
import { HttpError, json, type Handler } from '../server/http.js';
import * as auth from '../server/handlers/auth.js';
import * as cal from '../server/handlers/calendar.js';
import * as admin from '../server/handlers/admin.js';
import * as gem from '../server/handlers/gemini.js';

const fakeGemini = (async () => new Response('data: {"candidates":[{"content":{"parts":[{"text":"```html\\n<h1>Labas</h1>\\n```\\nPadariau."}]}}]}\n\n')) as unknown as typeof fetch;
const deps = testDeps(await testDb(), { now: () => new Date(), random: Math.random, fetch: fakeGemini });
const routes: [string, RegExp, Handler][] = [
  ['POST', /^\/api\/login$/, auth.login], ['POST', /^\/api\/logout$/, auth.logout],
  ['POST', /^\/api\/parent$/, auth.enterParent], ['DELETE', /^\/api\/parent$/, auth.leaveParent],
  ['GET', /^\/api\/state$/, cal.state], ['GET', /^\/api\/submissions\/\d+\/\d+$/, cal.getSubmission],
  ['PUT', /^\/api\/submissions\/\d+\/\d+$/, cal.putSubmission], ['PUT', /^\/api\/evaluations\/\d+$/, cal.putEvaluation],
  ['DELETE', /^\/api\/evaluations\/\d+$/, cal.removeEvaluation], ['POST', /^\/api\/spin$/, cal.spinWheel],
  ['POST', /^\/api\/participants$/, admin.addParticipantH], ['PATCH', /^\/api\/participants\/\d+$/, admin.patchParticipant],
  ['PUT', /^\/api\/treats$/, admin.putTreats], ['PATCH', /^\/api\/settings$/, admin.patchSettings],
  ['POST', /^\/api\/import$/, admin.importH], ['POST', /^\/api\/gemini$/, gem.chat], ['GET', /^\/api\/gemini\/models$/, gem.models],
];
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  if (url.pathname.startsWith('/api/')) {
    const r = routes.find(([m, p]) => m === req.method && p.test(url.pathname));
    let out: Response;
    try {
      out = r ? await r[2](deps, new Request(url, { method: req.method, headers: req.headers as HeadersInit, body: chunks.length ? Buffer.concat(chunks) : undefined }))
        : json({ error: 'Nerasta' }, 404);
    } catch (e) { out = e instanceof HttpError ? json({ error: e.message }, e.status) : json({ error: String(e) }, 500); }
    res.writeHead(out.status, Object.fromEntries([...out.headers].filter(([k]) => k !== 'set-cookie')));
    for (const c of out.headers.getSetCookie()) res.appendHeader('set-cookie', c.replace('; Secure', ''));
    res.end(Buffer.from(await out.arrayBuffer()));
    return;
  }
  const file = join('dist', url.pathname === '/' ? 'index.html' : url.pathname);
  try { res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(await readFile(file)); }
  catch { res.writeHead(404); res.end(); }
}).listen(8787, () => console.log('http://localhost:8787  password: eglute'));
```

- [ ] **Step 3: Write `scripts/e2e.mjs`**

```js
// Two browser contexts = two devices. Run with: npm run build && (npm run local &) && node scripts/e2e.mjs
import { chromium } from 'playwright';

const URL = 'http://localhost:8787/';
const b = await chromium.launch();
const errors = [];
async function device() {
  const c = await b.newContext();
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(URL);
  await p.fill('#lpw', 'eglute');
  await p.click('#lform button[type=submit]');
  await p.click('#iskip');
  await p.waitForFunction(() => document.getElementById('sync').textContent === 'Sinchronizuota');
  return p;
}
const pc = await device();
// pc: create PIN, add two participants, unlock, choose model
await pc.fill('#pin', '1234'); await pc.click('#pgo');
await pc.waitForSelector('#ptools:not([hidden])');
for (const n of ['Kajus', 'Austėja']) { await pc.fill('#jn', n); await pc.click('#join button'); await pc.waitForFunction(x => document.getElementById('kids').textContent.includes(x), n); }
await pc.click('#unlock');
await pc.evaluate(() => fetch('/api/settings', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ geminiModel: 'models/fake' }) }));

// phone: sees participants, submits day 1 through the workshop
const phone = await device();
await phone.waitForFunction(() => document.getElementById('kids').textContent.includes('Austėja'));
await phone.click('.door[data-d="1"]');
await phone.click('[data-who="1"]');
await phone.fill('#wq', 'Sukurk puslapį');
await phone.click('[data-wsend]');
await phone.waitForSelector('[data-wsub]');
await phone.click('[data-wsub]');
await phone.waitForFunction(() => document.getElementById('wmsg').textContent.startsWith('Pateikta'));

// pc: sees the submission after a poll, evaluates, Austėja spins on the phone
await pc.evaluate(() => window.dispatchEvent(new Event('focus')));
await pc.click('.door[data-d="1"]');
await pc.waitForSelector('[data-done]');
await pc.click('[data-done]');
await phone.evaluate(() => window.dispatchEvent(new Event('focus')));
await phone.waitForSelector('[data-spin="1"]');
await phone.click('[data-spin="1"]');
await phone.waitForFunction(() => document.getElementById('res').textContent.includes('laimėjo'));
console.log('kids on pc:', await pc.textContent('#kids'));
console.log('errors:', errors);
await b.close();
if (errors.length) process.exit(1);
```

- [ ] **Step 4: Run it**

Run:
```bash
npm run build && (npx tsx scripts/local-server.ts > /tmp/local.log 2>&1 &) && sleep 3 && node scripts/e2e.mjs; pkill -f local-server.ts
```
Expected: prints `kids on pc:` with Austėja having points and 1 treat, `errors: []`, exit 0. Any failure here is a port bug: fix it in the UI module it points to, rerun.

- [ ] **Step 5: Commit**

```bash
git add scripts package.json package-lock.json
git commit -m "Add local server and two-device end-to-end check"
```

---

### Task 18: CI, README and final verification

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `README.md`

- [ ] **Step 1: Write `.github/workflows/ci.yml`**

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

- [ ] **Step 2: Rewrite `README.md`**

```markdown
# AI advento kalendorius

24-day advent calendar (in Lithuanian) that teaches kids aged 11-14 (and one parent) to create with AI, with a built-in Gemini workshop. Each day everyone gets the same task, submits their work, a parent scores it, and the day's winner spins a treat wheel.

All family devices share the same data: participants, submissions, scores and treats live in Postgres behind a small API on Vercel.

## Architecture

- `index.html`, `src/`: Vite + TypeScript frontend. `src/domain/` holds the game rules (scoring, winners, treats, unlock dates) shared with the server.
- `api/`: Vercel Functions, thin wrappers over `server/handlers/`.
- `server/`: auth (family password cookie, parent PIN), repository on Drizzle ORM, Gemini proxy (key stays on the server, 200 calls per day).
- `drizzle/`: SQL migrations, applied on every Vercel build.

## Develop

    npm install
    npm test          # domain + API tests on in-memory Postgres (PGlite)
    npm run lint
    npm run build
    npm run local     # after build: http://localhost:8787, password "eglute", in-memory data

`npm run dev` runs `vercel dev` against the real database once the project is linked (below).

## Deploy (once)

1. Push this repo to GitHub and import it at vercel.com/new (framework: Vite is detected; `vercel.json` sets the build).
2. Vercel project - Storage - Create - Neon (Postgres). Connect it to all environments and enable "create a database branch for preview deployments". This sets `DATABASE_URL`.
3. Vercel project - Settings - Environment Variables:
   - `FAMILY_PASSWORD`: what the family types once per device.
   - `SESSION_SECRET`: 32+ random characters (`openssl rand -base64 48`).
   - `GEMINI_API_KEY`: from aistudio.google.com, "Get API key".
4. Redeploy. Open the site, enter the family password, open "Tėvams", create the PIN, press "Gauti modelių sąrašą", pick a model and save.
5. On the computer that used the old single-file version: parent mode - "Perkelti šio įrenginio duomenis".

After that, every push to `main` deploys; pull requests get preview deployments with their own database branch.
```

- [ ] **Step 3: Full verification**

Run: `npm ci && npm run lint && npm test && npm run build`
Expected: lint exit 0; vitest prints all test files passed (content, domain, auth, schema, state, write, import, handlers, gemini, client); build writes `dist/`. Record the actual output in the completion report.

- [ ] **Step 4: Commit**

```bash
git add .github README.md
git commit -m "Add CI workflow and deployment README"
```

- [ ] **Step 5: Hand-off for deployment**

Deployment needs the user's Vercel and Google accounts. Ask the user to run `! npx vercel login` and `! npx vercel link`, then follow README "Deploy (once)". After the first deploy, open the production URL on two devices and repeat the Task 17 flow by hand.
```

---

## Self-review notes

- Spec coverage: architecture (Tasks 4, 11), data model (4), every API route (9, 10, 11), family password and server PIN (5, 9, 16), polling (12, 16), Gemini key server-side and daily limit (10), import (8, 14), domain module shared with server (3, 7), CI with only `actions/checkout` and `actions/setup-node` (18), env vars (4, 18), error handling 401/403/409/5xx (5, 13, 15), tests (every task). Amendments listed at the top.
- Gemini test: Step 2 of Task 10 explicitly fixes the limit value before the first run.
- Type names checked across tasks: `CalendarState`, `Submission.hasHtml/hasImage`, `Evaluation.sc/bon/tr`, `Q`, `Db`, `Deps`, `api.*` names match their uses in UI tasks.

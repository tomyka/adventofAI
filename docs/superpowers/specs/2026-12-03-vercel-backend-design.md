# AI advent calendar on Vercel - design

Date: 2026-12-03
Status: approved

## Problem

The calendar is one static `index.html` on GitHub Pages. All data (participants, PIN, submissions, evaluations, treats) lives in each browser's localStorage, so a phone opening the same link sees nothing the PC created. The Gemini API key is also pasted per browser. Goal: every family device sees the same data, the key lives on the server, and the code is a normal buildable, tested project.

## Decisions

- Hosting: Vercel (static frontend + Vercel Functions), one project, preview deploys per branch, production from `main`.
- Database: Neon Postgres via Vercel Marketplace, accessed with Drizzle ORM and SQL migrations.
- Frontend: Vite + TypeScript port of the existing page. Same HTML, CSS, Lithuanian copy and behaviour. No framework.
- Access: one shared family password per device, parent PIN checked on the server.
- Sync: polling `GET /api/state` every 10 s and on window focus. No realtime push.
- The uncommitted Firebase/family-link approach is dropped; the Firebase code committed in `abcc2c2` is removed by the port.

## Architecture

```
browser (Vite build, static on Vercel CDN)
   |  fetch /api/*  (httpOnly signed cookie)
   v
Vercel Functions (Node, TypeScript)  --->  Neon Postgres
   |
   +--> Gemini API (GEMINI_API_KEY, SSE streamed back to the browser)
```

## Data model

| table | columns | notes |
|---|---|---|
| `participants` | `id serial PK`, `name text`, `hidden bool`, `position int` | position keeps today's order (index `k`) |
| `settings` | `id int PK = 1`, `all_unlocked bool`, `pin_hash text null`, `gemini_model text null`, `image_model text null` | single row |
| `submissions` | `day int`, `participant_id int FK`, `link text`, `what text`, `prompt text`, `bonus bool`, `html text null`, `image text null`, `submitted_at timestamptz`; PK (`day`, `participant_id`) | `image` is the validated `data:image/...;base64` string used today |
| `evaluations` | `day int PK`, `scores jsonb` (participant_id -> 4 ints 1-5), `bonus jsonb` (participant_id -> bool), `evaluated_at timestamptz` | |
| `treats` | `id serial PK`, `name text`, `quantity int` | seeded from today's `TREATS0` |
| `treat_awards` | `day int`, `participant_id int`, `treat_id int FK`; PK (`day`, `participant_id`) | deleted with the evaluation on re-evaluate |

Treats left = `quantity` minus count of awards, as today.

## API

All bodies validated with zod at the function boundary. Errors return `{error: string}` with a 4xx/5xx status; the UI shows them in the existing `#sync` label.

| route | role | purpose |
|---|---|---|
| `POST /api/login {password}` | none | compares with `FAMILY_PASSWORD` (constant-time), sets cookie `role=family`, 60 days |
| `POST /api/logout` | any | clears cookie |
| `POST /api/parent {pin}` | family | first call sets `pin_hash` (scrypt, >= 4 digits); later calls verify; sets `role=parent`, 12 h |
| `GET /api/state` | family | participants, settings (without `pin_hash`, plus `pin_set: bool`), submissions, evaluations, treats, awards, `role` |
| `PUT /api/submissions/:day/:pid` | family | create or update; rejected once the day is evaluated or the day is locked |
| `DELETE /api/submissions/:day/:pid` | family | same guards |
| `PUT /api/evaluations/:day` | parent | publish scores |
| `DELETE /api/evaluations/:day` | parent | re-evaluate; also deletes that day's awards |
| `POST /api/spin {day, pid}` | family | picks a random treat with stock left in one transaction, records the award; only for a winner of that day without an award |
| `POST/PATCH /api/participants` | parent | add, rename, hide/unhide |
| `PUT /api/treats` | parent | replace treat list |
| `PATCH /api/settings` | parent | `all_unlocked`, models |
| `GET /api/gemini/models` | parent | lists models with the server key |
| `POST /api/gemini {day, pid, messages, image?}` | family | proxies `streamGenerateContent?alt=sse` with the server key; 200 calls per day per deployment, counted in a `gemini_usage(date, count)` table |
| `POST /api/import {S, SUB, EV}` | parent | one-time import of old localStorage data; inserts only rows that do not exist |

Winner and day-lock rules used by the server (spin, submission guards) come from the same `src/domain` module the UI uses.

Sessions: cookie value `role.expiry.hmac` signed with `SESSION_SECRET` (HMAC-SHA256), `HttpOnly; Secure; SameSite=Lax`. No users table.

## Frontend structure

- `src/domain/`: pure logic moved from today's code without behaviour change: `score`, `winners`, `treatsLeft`, `isOpen(day, now, allUnlocked)`, `stats`. Unit-tested.
- `src/content/`: static data (`D` days, `ST` story, `CATS`, `CR`, `ELVES`, `TREATS0`, ornament parts).
- `src/ui/`: one module per area: grid, day card (submit + evaluate + wheel), kids scoreboard, story/garden/ornament, intro, parent panel, AI workshop, login screen.
- `src/api/client.ts`: typed fetch wrapper; `src/state.ts` holds the last `/api/state` and re-renders on change.
- `index.html` keeps the markup; CSS moves to `src/styles.css`.
- localStorage keeps only the per-device AI chat history (`aiadv_chat`). The Gemini key field is removed; the parent only picks models.

## Migration of existing data

Parent mode shows "Perkelti šio įrenginio duomenis" while the old `aiadv26c` key exists in localStorage. It posts the data to `/api/import`; on success the button disappears and the old key is renamed to `aiadv26c_imported`. Old participant index `k` maps to participants created in order. The old PIN hash is not imported (different hash scheme): the parent sets a PIN on the server first, then imports.

## Build, test, deploy

- Node 22, npm. Scripts: `dev` (vite + `vercel dev` for functions), `build` (`tsc --noEmit && vite build`), `test` (vitest), `lint` (eslint), `db:migrate` (drizzle-kit migrate).
- Tests: domain unit tests; API handler tests against an in-process Postgres (`@electric-sql/pglite`) covering auth, submission guards, evaluation, spin stock limits, import idempotency; Gemini proxy tested with a stubbed `fetch`.
- CI: `.github/workflows/ci.yml` on push and PR, using only `actions/checkout` and `actions/setup-node`, running lint, test, build.
- Deploy: Vercel Git integration; build command runs `npm run db:migrate && npm run build`.
- Env vars: `DATABASE_URL`, `FAMILY_PASSWORD`, `SESSION_SECRET`, `GEMINI_API_KEY`.

## Error handling

- Network or 5xx: keep showing the last state, `#sync` says the connection dropped; polling retries.
- 401: show the login screen. 403 on a parent route: drop parent mode in the UI.
- Spin with no stock left: 409, UI shows the existing "no treats left" text.

## Out of scope

Personal accounts per participant, realtime push, admin dashboard, offline editing.

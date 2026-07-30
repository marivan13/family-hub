# Family Hub — Claude Code guide

This file is the primary working brief for Claude Code (and other coding
agents) in this repository. Read it before changing code. For deeper detail
see `docs/architecture.md`. For brainstorming features see
`docs/feature-brief.md`.

## What this project is

Private family web app: sections for shared household life (todos, cleaning
plan, personal trackers). Auth is **email magic link** (no passwords). Data
privacy uses Supabase **Row-Level Security**.

## Stack (do not invent alternatives)

- Next.js **16** App Router, React **19**, TypeScript, Tailwind **v4**
- Supabase JS + `@supabase/ssr` (cookie sessions)
- Auth session refresh / route guard lives in **`proxy.ts`** (Next.js 16
  renamed middleware → proxy). Do not reintroduce `middleware.ts`.
- Local port: **1313** (`npm run dev`)
- Production: **Vercel** from branch **`main`**; day-to-day work on **`develop`**

## Hard rules

1. **Follow existing patterns** in the nearest section (`todos`, `cleaning`,
   `tracker`, `settings`) — server Components for reads, `"use server"`
   actions for writes, small client components for interactivity.
2. **RLS first.** Every new table needs policies. Prefer one of the two
   established models (see below). Never rely on UI-only checks for privacy.
3. **Migrations are manual SQL files** under `supabase/migrations/` named
   `000N_short_name.sql`. They must be idempotent where practical
   (`if not exists`, `on conflict do nothing`). Tell the human to run new
   migrations in the Supabase SQL Editor.
4. **Do not commit secrets.** `.env.local` is gitignored. Never put
   `SUPABASE_SERVICE_ROLE_KEY` or `DEV_LOGIN_*` into Vercel/production.
5. **Dev quick-login** (`lib/dev-login.ts`, `app/login/dev-login*`) is
   local-only (`NODE_ENV === "development"` + `DEV_LOGIN_ENABLED=true`).
   Do not weaken this guard.
6. **Next.js 16 differs** from older training data. Prefer reading
   `node_modules/next/dist/docs/` when unsure. See `AGENTS.md`.
7. Keep UI responsive (phone + laptop). Prefer simple zinc/neutral Tailwind
   styling consistent with existing pages.
8. Cleaning / Tracker UI copy is largely **Russian**; Todos / Settings /
   login are largely **English**. Match the section you edit unless asked
   to unify language.

## Sharing models (pick deliberately)

### A. Owned content (Todos, Trackers)

- Columns: `owner_id`, `visibility` (`shared` | `private`)
- RLS: read/update when `visibility = 'shared' OR owner_id = auth.uid()`;
  insert with `owner_id = auth.uid()`; delete usually owner-only
  (tracker updates are owner-only even when shared — family can view)

### B. Fully shared household / config (Categories, Cleaning)

- No `owner_id` / `visibility`
- RLS: authenticated can select/insert/update/delete
- Use for things that belong to the household as a whole

## Where code lives

```
app/login/                 magic link + optional local quick login
app/auth/callback/         OTP/code exchange → session cookies
app/(app)/                 authenticated shell (nav in layout)
  todos/ cleaning/ tracker/ settings/
lib/supabase/              client.ts, server.ts, middleware.ts (used by proxy), admin.ts
lib/types.ts               shared TS types
lib/cleaning/              recurrence + occurrence sync (no cron)
proxy.ts                   session refresh + auth redirects
supabase/migrations/       0001…0004 (and next)
```

## Workflow expectations

- Default branch for new work: **`develop`**
- Ship to production: merge to **`main`** (Vercel production branch)
- After schema changes: add a migration file and remind the user to run it
  in Supabase (local and production share the same hosted project today)
- Prefer small, focused diffs; do not rewrite unrelated sections
- Run `npx tsc --noEmit` and `npm run lint` after substantive changes

## Current product surface

| Route | Feature |
|---|---|
| `/` | Dashboard cards |
| `/todos` | Todos with category / priority / assignee / shared\|private |
| `/cleaning` | Calendar + plan (zones, templates, recurrence) |
| `/tracker` | Today feed + my trackers (checkbox / text) |
| `/settings` | Shared categories |
| `/login` | Magic link (+ optional local quick login) |

## Env vars (summary)

| Name | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | browser-safe; RLS protects data |
| `NEXT_PUBLIC_SITE_URL` | local | `http://localhost:1313`; optional in prod |
| `DEV_LOGIN_ENABLED` | no | local only |
| `DEV_LOGIN_EMAIL` | no | local only |
| `SUPABASE_SERVICE_ROLE_KEY` | no | local quick-login only; never ship |

## When starting a new feature

1. Confirm shared vs private vs fully-shared model with the user if unclear.
2. Add migration → types in `lib/types.ts` → server actions → page/UI.
3. Wire nav (`components/app-nav.tsx`) and dashboard card if it is a new
   top-level section.
4. Update `docs/feature-brief.md` / `docs/architecture.md` if the data model
   or patterns changed.

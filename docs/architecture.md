# Family Hub — Architecture

## Auth & sessions

- Magic link / email OTP via `supabase.auth.signInWithOtp` on `/login`.
- Callback: `app/auth/callback/route.ts` exchanges `code` for a session.
- `proxy.ts` calls `lib/supabase/middleware.ts` → `updateSession`:
  - refreshes cookies via `getUser()`
  - redirects unauthenticated users to `/login`
  - redirects authenticated users away from `/login` to `/`
- Browser client: `lib/supabase/client.ts`
- Server client (cookies): `lib/supabase/server.ts`
- Admin client (service role, server-only): `lib/supabase/admin.ts` — used
  only by local quick-login.

### Local quick login

When `NODE_ENV=development` and `DEV_LOGIN_ENABLED=true` and
`DEV_LOGIN_EMAIL` is set, `/login` shows a button that:

1. Uses the service-role admin API to ensure the user exists
2. `generateLink({ type: 'magiclink' })` without sending email
3. `verifyOtp({ token_hash })` on the cookie server client
4. Redirects to `/`

This must never be enabled in production.

## App routing

Authenticated pages live under `app/(app)/` with a shared layout that loads
the user and renders `components/app-nav.tsx`.

Writes go through Server Actions in each section’s `actions.ts`. Pages are
Server Components that query Supabase (RLS-filtered) and pass props to client
components.

## Data model

### Core

| Table | Purpose | Sharing |
|---|---|---|
| `profiles` | One row per auth user (trigger on signup) | readable by authenticated |
| `categories` | Shared labels (name, color) | fully shared |
| `todos` | Family todos | owned + shared/private |
| `cleaning_zones` | Rooms/areas | fully shared |
| `cleaning_task_templates` | Seeded + custom task ideas | fully shared |
| `cleaning_tasks` | Active recurring plan | fully shared |
| `cleaning_occurrences` | Calendar instances / checkoffs | fully shared |
| `trackers` | Personal tracking definitions | owned + shared/private |
| `tracker_entries` | Daily logs for a tracker | follow tracker visibility; only owner writes |

Migrations: `supabase/migrations/0001_init.sql` … `0004_tracker.sql`.

### Cleaning recurrence notes

- A task uses **either** `weekdays int[]` (ISO 1=Mon…7=Sun) **or**
  `interval_unit` + `interval_value` — enforced by a DB check constraint.
- Occurrences are created/carried forward lazily on page load by
  `lib/cleaning/sync.ts` (`ensureCleaningOccurrences`) — no cron.
- Completing an occurrence schedules the next due date via
  `lib/cleaning/recurrence.ts`.

### Tracker notes

- `kind`: `checkbox` (one done-state per day) or `text` (many notes per day).
- Partial unique index: at most one checkbox-style entry per tracker/day.

## UI conventions

- Tailwind utility classes; zinc palette; rounded-xl cards/rows.
- Forms: native inputs/selects; `useTransition` for pending UI.
- Section nav labels: Home, Todos, Уборка, Трекер, Settings.

## Deployment topology

```
Browser → Vercel (Next.js on main)
            ↓
         Hosted Supabase (Auth + Postgres + RLS)
```

Local `next dev` uses the **same** hosted Supabase project. Migrations applied
in the dashboard affect both local and production data.

## Extending the app

1. Decide sharing model (owned vs fully shared).
2. Add `supabase/migrations/000N_….sql` with RLS.
3. Extend `lib/types.ts`.
4. Add `app/(app)/<section>/` with `page.tsx` + `actions.ts` + client UI.
5. Link from `components/app-nav.tsx` and optionally dashboard `page.tsx`.
6. Document in `docs/feature-brief.md` if the model grows.

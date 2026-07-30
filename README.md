# Family Hub

A private web app for a family to store and share information across sections
(Todos, Cleaning, Tracker; more planned). Family members sign in with email
via a **magic link** (no passwords). Most content is either **shared** with
everyone or **private** to the owner; some household sections (Cleaning) are
fully shared.

## Stack

- **Next.js 16** (App Router, TypeScript, React 19, Tailwind CSS v4)
- **Supabase** (Postgres + Auth magic link + Row-Level Security)
- **Vercel** for production hosting
- Local app URL: `http://localhost:1313`

## Repo layout (high level)

```
app/
  login/                 # public magic-link login (+ optional local quick login)
  auth/callback/         # magic-link code exchange
  (app)/                 # authenticated area (guarded by proxy.ts)
    todos/ cleaning/ tracker/ settings/
components/              # shared UI (nav)
lib/                     # supabase clients, types, section helpers
supabase/migrations/     # numbered SQL migrations (run manually in Supabase)
docs/                    # architecture, feature brief, Claude Code kickoff
proxy.ts                 # Next.js 16 auth/session proxy (replaces middleware.ts)
```

## Local setup

1. Clone the repo and install deps:

```bash
npm install
```

2. Copy env template and fill values:

```bash
cp .env.example .env.local
```

Required:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page (anon / publishable key) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:1313` for local |

Optional (local testing only — **never** set on Vercel):

| Variable | Purpose |
|---|---|
| `DEV_LOGIN_ENABLED=true` | Show “Quick login” on `/login` |
| `DEV_LOGIN_EMAIL` | Your email only |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API → **service_role** (secret) |

3. Apply SQL migrations in order in the Supabase **SQL Editor** (paste & Run each file):

- `supabase/migrations/0001_init.sql`
- `supabase/migrations/0002_categories_priority_assignee.sql`
- `supabase/migrations/0003_cleaning.sql`
- `supabase/migrations/0004_tracker.sql`

4. Supabase Auth → URL Configuration:

- Site URL: `http://localhost:1313`
- Redirect URLs: include `http://localhost:1313/**` (and later the Vercel URL)

5. Start the app:

```bash
npm run dev
```

Open [http://localhost:1313](http://localhost:1313).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port **1313** |
| `npm run build` | Production build |
| `npm run start` | Serve production build on 1313 |
| `npm run lint` | ESLint |

## Git / deploy workflow

- Day-to-day work: branch **`develop`**
- Production: branch **`main`** → auto-deploys on **Vercel**
- Typical ship path: merge `develop` → `main` and push `main`

Vercel env vars (Production): only

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Do **not** set `DEV_LOGIN_*` or `SUPABASE_SERVICE_ROLE_KEY` on Vercel.
`NEXT_PUBLIC_SITE_URL` can be omitted in production (login falls back to
`window.location.origin`).

After deploy, add the production URL to Supabase Auth redirect URLs /
Site URL.

## Features today

| Section | Path | Sharing model |
|---|---|---|
| Todos | `/todos` | shared / private per row; categories, priority, assignee |
| Cleaning (Уборка) | `/cleaning` | fully shared household plan + calendar |
| Tracker (Трекер) | `/tracker` | personal trackers; optional shared visibility |
| Settings | `/settings` | shared category config |

## Documentation for agents

| File | Purpose |
|---|---|
| [`CLAUDE.md`](./CLAUDE.md) | Primary instructions for Claude Code |
| [`AGENTS.md`](./AGENTS.md) | Short agent pointers + Next.js 16 note |
| [`docs/architecture.md`](./docs/architecture.md) | Patterns, data model, conventions |
| [`docs/feature-brief.md`](./docs/feature-brief.md) | Context for brainstorming new features |
| [`docs/claude-code-kickoff.md`](./docs/claude-code-kickoff.md) | Paste-ready kickoff prompt for Claude Code |

## Security notes

- Privacy is enforced with **Postgres RLS**, not only UI.
- Never commit `.env.local`.
- Never put the **service_role** key in client code or Vercel env for this app
  (it is only for optional local quick-login).

# Claude Code kickoff prompt

Copy everything in the fenced block below into a **new Claude Code session**
in this repo (`family-hub`). Adjust the last “Current task” paragraph to
whatever you want done next.

```text
You are working in the Family Hub repository (Next.js 16 + Supabase family app).

Before writing any code, read these files in order:
1. CLAUDE.md          — hard rules, stack, RLS patterns, workflow
2. docs/architecture.md
3. README.md          — setup / env / deploy
4. AGENTS.md          — Next.js 16 caveat

Then skim the existing section you will touch (e.g. app/(app)/todos or
cleaning or tracker) and match its patterns exactly.

Project facts you must respect:
- Local server: npm run dev → http://localhost:1313
- Auth: magic link; session refresh/guard in proxy.ts (NOT middleware.ts)
- Privacy: Supabase RLS — never UI-only
- Sharing models: (A) owner_id + visibility shared|private, or (B) fully
  shared authenticated CRUD (categories / cleaning)
- Schema changes: add supabase/migrations/000N_name.sql and tell me to run
  it in the Supabase SQL Editor
- Git: work on develop; production is main → Vercel
- Never commit .env.local; never enable DEV_LOGIN_* or service_role on Vercel
- Keep diffs focused; run tsc --noEmit and npm run lint after substantive edits
- Match language of the section (Cleaning/Tracker mostly Russian; Todos/Settings English)

Current task:
<DESCRIBE THE FEATURE OR BUG FIX HERE>

If anything about shared vs private, data model, or UX is ambiguous, ask me
before implementing. Prefer a short plan, then implement.
```

## Optional shorter prompt

If Claude Code already loaded `CLAUDE.md` automatically:

```text
Read CLAUDE.md and docs/architecture.md if you have not yet.

Task: <DESCRIBE HERE>

Follow existing section patterns + RLS. Add a SQL migration if the schema
changes and remind me to run it in Supabase. Work on develop. Ask before
guessing on sharing model or UX.
```

## After Claude Code finishes a feature (checklist for you)

1. Run new migration(s) in Supabase SQL Editor if any were added.
2. `npm run dev` and smoke-test on http://localhost:1313
3. Commit on `develop` and push.
4. When ready for production: merge `develop` → `main`, push `main` (Vercel).
5. If auth URLs changed, update Supabase Auth URL Configuration.

# Family Hub — Context Brief for Feature Brainstorming

Paste everything below to another AI agent when brainstorming new features.
Ask it to return one write-up per feature idea, using the "Output format"
section at the bottom. Bring those write-ups to Claude Code (or Cursor) to
implement — see `docs/claude-code-kickoff.md` and `CLAUDE.md`.

## Project summary

Family Hub is a private web app for a family to store and share information
across sections. It currently has Todos, Cleaning (shared household plan +
calendar), and Tracker (personal checkbox/text logs with optional sharing);
more sections (documents, recipes, etc.) are planned. Family members log in
with their email via a magic link (no passwords). Each piece of data is
either **shared** (visible to every logged-in family member) or **private**
(visible only to its owner) — except fully-shared operational sections like
Cleaning, which have no private mode at all (see "The core sharing pattern"
below).

## Tech stack

- **Next.js 16** (App Router, TypeScript, Turbopack), Tailwind CSS v4
- **Supabase**: Postgres database, Auth (magic link / email OTP), and
  Row-Level Security (RLS) — privacy is enforced in the database, not just
  in UI code
- Runs locally at `http://localhost:1313`
- Production: **Vercel** (branch `main`); day-to-day git work on `develop`
- Same **hosted Supabase** project for local and production

## Data model so far

- `profiles` — one row per family member (id, email, display_name),
  auto-created on first sign-in via a trigger.
- `categories` — shared, family-configurable labels (id, name, color),
  manageable from a **Settings** page. Any logged-in member can create,
  rename, recolor, or delete a category.
- `todos` — id, owner_id, title, is_done, visibility (`shared` | `private`),
  category_id (nullable → categories), priority (`low` | `medium` | `high`),
  assignee_id (nullable → profiles), created_at, updated_at.
- `cleaning_zones` — shared list of rooms/areas in the house (id, name,
  sort_order), managed from the Cleaning page.
- `cleaning_task_templates` — recommended cleaning tasks (seeded + custom),
  used only to prefill the "add task" form: title, description, tier
  (`daily` | `weekly` | `general`), suggested recurrence (weekdays or
  interval), is_custom.
- `cleaning_tasks` — the family's active recurring cleaning plan: title,
  description, zone_id (nullable → cleaning_zones), tier, recurrence
  (`weekdays` int[] **or** `interval_unit` + `interval_value` — never both),
  default_assignee_id (nullable → profiles), is_active, created_at,
  updated_at. Fully shared, no owner_id.
- `cleaning_occurrences` — one calendar instance per due date for a
  `cleaning_task`: task_id, due_date, assignee_id (nullable → profiles),
  is_done, completed_at, completed_by. Missed ones are carried forward to
  today (due_date updated in place) rather than duplicated — see
  `lib/cleaning/sync.ts`.
- `trackers` — personal things to track: id, owner_id, title, kind
  (`checkbox` | `text`), visibility (`shared` | `private`, default private),
  created_at, updated_at. Same owner_id + visibility RLS as todos. Only the
  owner logs entries; shared means the family can see the tracker and its
  entries.
- `tracker_entries` — logs for a tracker on a date: tracker_id, owner_id,
  entry_date, text_value (nullable; required for text kind), is_done
  (checkbox). At most one checkbox-style entry per tracker per day (partial
  unique index where text_value is null); many text entries per day allowed.

## The core sharing pattern (applies to every new section)

Every "content" table follows the same shape and should keep following it:

- `owner_id` → the profile that created the row
- `visibility` → `'shared'` (everyone can see/edit) or `'private'`
  (only the owner can see/edit)
- RLS policies: SELECT/UPDATE allowed when `visibility = 'shared' OR
  owner_id = auth.uid()`; INSERT requires `owner_id = auth.uid()`; DELETE
  restricted to the owner.

New reference/config tables (like `categories`) that the whole family
manages together are simply readable/writable by all authenticated users —
no per-row ownership needed.

Some sections are inherently a shared household concern rather than
per-user content — e.g. the whole **Cleaning** section (`cleaning_zones`,
`cleaning_task_templates`, `cleaning_tasks`, `cleaning_occurrences`). These
tables skip `owner_id`/`visibility` entirely and are readable/writable by
all authenticated users, same RLS shape as `categories`, even though they
hold real per-row state (assignments, completion) rather than just
reference data.

## Current app structure

```
app/
├── login/page.tsx              # magic-link login (public)
├── auth/callback/route.ts      # exchanges magic-link code for a session
└── (app)/                      # requires login (enforced in proxy.ts)
    ├── layout.tsx              # nav (Home / Todos / Уборка / Трекер / Settings)
    ├── page.tsx                # dashboard
    ├── todos/                  # todos list, add form, inline edit
    ├── cleaning/               # calendar (agenda) + plan (tasks/zones/templates) tabs
    ├── tracker/                # Today feed + My trackers (checkbox / text)
    └── settings/               # category manager (add/edit/delete)
components/app-nav.tsx          # top navigation
lib/supabase/                   # browser + server clients; middleware helpers used by proxy.ts
lib/cleaning/                   # recurrence math + occurrence auto-carry-forward sync
lib/dev-login.ts                # local-only quick-login gate
lib/types.ts                    # shared TypeScript types
proxy.ts                        # Next.js 16 session refresh + auth redirects
supabase/migrations/            # versioned SQL migrations (0001 … 0004, ...)
```

Server actions (in each section's `actions.ts`) handle all writes; pages are
server components that fetch data (RLS-filtered) and pass it to small client
components for interactivity.

For implementation rules used by coding agents, see `CLAUDE.md` and
`docs/architecture.md`.

## Family context

- Small number of family members (not a large multi-tenant product) — trust
  between members is high, so simplicity is favored over heavy permission
  systems.
- Used on both phones and laptops, so UI must stay responsive.

---

## Output format (please use this per feature idea)

For each feature idea, return:

1. **Name** — short feature name.
2. **Problem / motivation** — why a family would want this, in 1-2
   sentences.
3. **User story** — "As a family member, I can ... so that ...".
4. **Shared vs. private** — does this feature need the shared/private
   model, or is it inherently shared (like categories), or something else?
5. **Data model** — new table(s) or new column(s) on existing tables,
   described plainly (name, type, references). Note any that need their own
   RLS policies vs. reusing the existing pattern.
6. **UI/pages affected** — new pages/sections, or changes to existing ones
   (e.g. "new field on the todo add form and item row").
7. **Key interactions** — the main things a user does (add/edit/delete/
   filter/sort/assign/etc.), called out as a short list.
8. **Open questions / edge cases** — anything ambiguous that I should
   decide on or ask the user about before implementing.
9. **Complexity guess** — small / medium / large.

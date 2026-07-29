-- ============================================================================
-- Family Hub — categories + todo priority & assignee
-- Run this in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- (Run AFTER 0001_init.sql.)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- categories: shared, family-configurable labels for todos (and future sections).
-- Any logged-in family member can view and manage them from the Settings page.
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(name) between 1 and 60),
  color      text not null default '#6b7280' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create policy "categories readable by authenticated"
  on public.categories for select
  to authenticated
  using (true);

create policy "categories insertable by authenticated"
  on public.categories for insert
  to authenticated
  with check (true);

create policy "categories updatable by authenticated"
  on public.categories for update
  to authenticated
  using (true)
  with check (true);

create policy "categories deletable by authenticated"
  on public.categories for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- todos: add category, priority, and assignee.
-- ----------------------------------------------------------------------------
alter table public.todos
  add column if not exists category_id uuid references public.categories (id) on delete set null,
  add column if not exists priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  add column if not exists assignee_id uuid references public.profiles (id) on delete set null;

create index if not exists todos_category_id_idx on public.todos (category_id);
create index if not exists todos_assignee_id_idx on public.todos (assignee_id);
create index if not exists todos_priority_idx on public.todos (priority);

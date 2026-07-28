-- ============================================================================
-- Family Hub — initial schema
-- Run this in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- profiles: one row per family member, linked to Supabase Auth users.
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Any logged-in family member can see everyone's profile (needed to show names).
create policy "profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

-- A user can create/update only their own profile row.
create policy "users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- Auto-create a profile whenever a new auth user is created (magic-link signup).
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- todos: the first "section". New sections (recipes, documents) will follow
-- this same owner_id + visibility pattern.
-- ----------------------------------------------------------------------------
create table if not exists public.todos (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 500),
  is_done    boolean not null default false,
  visibility text not null default 'private' check (visibility in ('shared', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists todos_owner_id_idx on public.todos (owner_id);
create index if not exists todos_visibility_idx on public.todos (visibility);

alter table public.todos enable row level security;

-- READ: you can see a todo if it's shared, or if you own it.
create policy "read shared or own todos"
  on public.todos for select
  to authenticated
  using (visibility = 'shared' or owner_id = auth.uid());

-- CREATE: you can only create todos owned by you.
create policy "insert own todos"
  on public.todos for insert
  to authenticated
  with check (owner_id = auth.uid());

-- UPDATE: you can edit your own todos, or any shared todo (family collaboration).
create policy "update shared or own todos"
  on public.todos for update
  to authenticated
  using (visibility = 'shared' or owner_id = auth.uid())
  with check (visibility = 'shared' or owner_id = auth.uid());

-- DELETE: only the owner can delete a todo.
create policy "delete own todos"
  on public.todos for delete
  to authenticated
  using (owner_id = auth.uid());

-- Keep updated_at fresh on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists todos_set_updated_at on public.todos;
create trigger todos_set_updated_at
  before update on public.todos
  for each row execute function public.set_updated_at();

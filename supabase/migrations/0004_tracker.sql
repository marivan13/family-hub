-- ============================================================================
-- Family Hub — personal trackers (checkbox + free-text) with optional sharing
-- Run this in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- (Run AFTER 0003_cleaning.sql.)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- trackers: each family member's own list of things to track.
-- Follows the todos owner_id + visibility pattern.
-- kind = 'checkbox' (did it today) | 'text' (free-text log entries).
-- ----------------------------------------------------------------------------
create table if not exists public.trackers (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references public.profiles (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 200),
  kind       text not null check (kind in ('checkbox', 'text')),
  visibility text not null default 'private' check (visibility in ('shared', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trackers_owner_id_idx on public.trackers (owner_id);
create index if not exists trackers_visibility_idx on public.trackers (visibility);

alter table public.trackers enable row level security;

create policy "read shared or own trackers"
  on public.trackers for select
  to authenticated
  using (visibility = 'shared' or owner_id = auth.uid());

create policy "insert own trackers"
  on public.trackers for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy "update own trackers"
  on public.trackers for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "delete own trackers"
  on public.trackers for delete
  to authenticated
  using (owner_id = auth.uid());

drop trigger if exists trackers_set_updated_at on public.trackers;
create trigger trackers_set_updated_at
  before update on public.trackers
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- tracker_entries: logged values for a tracker on a given date.
-- Checkbox trackers: at most one row per (tracker, date) with text_value null.
-- Text trackers: many rows per day, each with a non-empty text_value.
-- Only the tracker owner can create/edit/delete entries; anyone who can see
-- the tracker can read its entries.
-- ----------------------------------------------------------------------------
create table if not exists public.tracker_entries (
  id          uuid primary key default gen_random_uuid(),
  tracker_id  uuid not null references public.trackers (id) on delete cascade,
  owner_id    uuid not null references public.profiles (id) on delete cascade,
  entry_date  date not null default (timezone('utc', now()))::date,
  text_value  text check (text_value is null or char_length(text_value) between 1 and 2000),
  is_done     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- One checkbox-style entry (text_value is null) per tracker per day.
create unique index if not exists tracker_entries_checkbox_once_per_day
  on public.tracker_entries (tracker_id, entry_date)
  where text_value is null;

create index if not exists tracker_entries_tracker_id_idx on public.tracker_entries (tracker_id);
create index if not exists tracker_entries_entry_date_idx on public.tracker_entries (entry_date);
create index if not exists tracker_entries_owner_id_idx on public.tracker_entries (owner_id);

alter table public.tracker_entries enable row level security;

-- Readable if you own the entry, or the parent tracker is shared / yours.
create policy "read entries of visible trackers"
  on public.tracker_entries for select
  to authenticated
  using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.trackers t
      where t.id = tracker_id
        and (t.visibility = 'shared' or t.owner_id = auth.uid())
    )
  );

-- Only the tracker owner can log entries on their trackers.
create policy "insert own tracker entries"
  on public.tracker_entries for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.trackers t
      where t.id = tracker_id and t.owner_id = auth.uid()
    )
  );

create policy "update own tracker entries"
  on public.tracker_entries for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "delete own tracker entries"
  on public.tracker_entries for delete
  to authenticated
  using (owner_id = auth.uid());

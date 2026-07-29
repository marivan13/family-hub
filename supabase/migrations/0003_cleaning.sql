-- ============================================================================
-- Family Hub — cleaning plan (zones, task templates, recurring tasks, occurrences)
-- Run this in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- (Run AFTER 0002_categories_priority_assignee.sql.)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- cleaning_zones: shared list of rooms/areas in the house. Fully shared,
-- managed by any family member — same pattern as `categories`.
-- ----------------------------------------------------------------------------
create table if not exists public.cleaning_zones (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique check (char_length(name) between 1 and 60),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.cleaning_zones enable row level security;

create policy "cleaning_zones readable by authenticated"
  on public.cleaning_zones for select
  to authenticated
  using (true);

create policy "cleaning_zones insertable by authenticated"
  on public.cleaning_zones for insert
  to authenticated
  with check (true);

create policy "cleaning_zones updatable by authenticated"
  on public.cleaning_zones for update
  to authenticated
  using (true)
  with check (true);

create policy "cleaning_zones deletable by authenticated"
  on public.cleaning_zones for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- cleaning_task_templates: recommended tasks (seeded) + custom ones families
-- add themselves. Used only to prefill the "add task" form — fully shared.
-- ----------------------------------------------------------------------------
create table if not exists public.cleaning_task_templates (
  id                        uuid primary key default gen_random_uuid(),
  title                     text not null unique check (char_length(title) between 1 and 200),
  description               text,
  tier                      text not null check (tier in ('daily', 'weekly', 'general')),
  suggested_interval_unit  text check (suggested_interval_unit in ('day', 'week', 'month')),
  suggested_interval_value int check (suggested_interval_value is null or suggested_interval_value > 0),
  suggested_weekdays       int[] check (suggested_weekdays is null or suggested_weekdays <@ array[1,2,3,4,5,6,7]::int[]),
  is_custom                 boolean not null default false,
  created_at                timestamptz not null default now()
);

alter table public.cleaning_task_templates enable row level security;

create policy "cleaning_task_templates readable by authenticated"
  on public.cleaning_task_templates for select
  to authenticated
  using (true);

create policy "cleaning_task_templates insertable by authenticated"
  on public.cleaning_task_templates for insert
  to authenticated
  with check (true);

create policy "cleaning_task_templates updatable by authenticated"
  on public.cleaning_task_templates for update
  to authenticated
  using (true)
  with check (true);

create policy "cleaning_task_templates deletable by authenticated"
  on public.cleaning_task_templates for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- cleaning_tasks: the family's active recurring cleaning plan. Fully shared —
-- anyone can create, edit, assign, or delete any task (no owner_id).
-- Recurrence is expressed either as specific weekdays (weekly-style tasks) or
-- as a repeating interval (daily = every 1 day, general = every N weeks/months).
-- ----------------------------------------------------------------------------
create table if not exists public.cleaning_tasks (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null check (char_length(title) between 1 and 200),
  description         text,
  zone_id             uuid references public.cleaning_zones (id) on delete set null,
  tier                text not null check (tier in ('daily', 'weekly', 'general')),
  weekdays            int[] check (weekdays is null or weekdays <@ array[1,2,3,4,5,6,7]::int[]),
  interval_unit       text check (interval_unit in ('day', 'week', 'month')),
  interval_value      int check (interval_value is null or interval_value > 0),
  default_assignee_id uuid references public.profiles (id) on delete set null,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint cleaning_tasks_recurrence_xor check (
    (weekdays is not null and interval_unit is null and interval_value is null)
    or
    (weekdays is null and interval_unit is not null and interval_value is not null)
  )
);

create index if not exists cleaning_tasks_zone_id_idx on public.cleaning_tasks (zone_id);
create index if not exists cleaning_tasks_tier_idx on public.cleaning_tasks (tier);
create index if not exists cleaning_tasks_is_active_idx on public.cleaning_tasks (is_active);

alter table public.cleaning_tasks enable row level security;

create policy "cleaning_tasks readable by authenticated"
  on public.cleaning_tasks for select
  to authenticated
  using (true);

create policy "cleaning_tasks insertable by authenticated"
  on public.cleaning_tasks for insert
  to authenticated
  with check (true);

create policy "cleaning_tasks updatable by authenticated"
  on public.cleaning_tasks for update
  to authenticated
  using (true)
  with check (true);

create policy "cleaning_tasks deletable by authenticated"
  on public.cleaning_tasks for delete
  to authenticated
  using (true);

drop trigger if exists cleaning_tasks_set_updated_at on public.cleaning_tasks;
create trigger cleaning_tasks_set_updated_at
  before update on public.cleaning_tasks
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- cleaning_occurrences: the actual calendar instances — what shows up on the
-- calendar and gets checked off. At most one open (incomplete) occurrence per
-- task at any time; missed ones are carried forward by updating due_date
-- rather than duplicated (handled in application code). Fully shared.
-- ----------------------------------------------------------------------------
create table if not exists public.cleaning_occurrences (
  id           uuid primary key default gen_random_uuid(),
  task_id      uuid not null references public.cleaning_tasks (id) on delete cascade,
  due_date     date not null,
  assignee_id  uuid references public.profiles (id) on delete set null,
  is_done      boolean not null default false,
  completed_at timestamptz,
  completed_by uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  unique (task_id, due_date)
);

create index if not exists cleaning_occurrences_task_id_idx on public.cleaning_occurrences (task_id);
create index if not exists cleaning_occurrences_due_date_idx on public.cleaning_occurrences (due_date);
create index if not exists cleaning_occurrences_is_done_idx on public.cleaning_occurrences (is_done);

alter table public.cleaning_occurrences enable row level security;

create policy "cleaning_occurrences readable by authenticated"
  on public.cleaning_occurrences for select
  to authenticated
  using (true);

create policy "cleaning_occurrences insertable by authenticated"
  on public.cleaning_occurrences for insert
  to authenticated
  with check (true);

create policy "cleaning_occurrences updatable by authenticated"
  on public.cleaning_occurrences for update
  to authenticated
  using (true)
  with check (true);

create policy "cleaning_occurrences deletable by authenticated"
  on public.cleaning_occurrences for delete
  to authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- Seed data: zones (from the family's current printed schedule) and a starter
-- set of recommended task templates per tier. Safe to re-run.
-- ----------------------------------------------------------------------------
insert into public.cleaning_zones (name, sort_order) values
  ('Спальня 1', 1),
  ('Спальня 2', 2),
  ('Спальня 3', 3),
  ('Кабинет', 4),
  ('Гардероб', 5),
  ('Душевая', 6),
  ('Туалет 1', 7),
  ('Туалет 2', 8),
  ('Гостиная', 9),
  ('Кухня', 10),
  ('Гараж', 11),
  ('Сад', 12)
on conflict (name) do nothing;

insert into public.cleaning_task_templates
  (title, tier, suggested_interval_unit, suggested_interval_value, suggested_weekdays)
values
  ('Мыть посуду', 'daily', 'day', 1, null),
  ('Протереть кухонные поверхности', 'daily', 'day', 1, null),
  ('Вынести мусор', 'daily', 'day', 1, null),
  ('Застелить кровать', 'daily', 'day', 1, null),
  ('Быстро протереть раковину в ванной', 'daily', 'day', 1, null),
  ('Разложить вещи по местам', 'daily', 'day', 1, null),
  ('Пылесосить', 'weekly', null, null, array[1,3,5]),
  ('Влажная уборка полов', 'weekly', null, null, array[1,3,5]),
  ('Смена постельного белья и полотенец', 'weekly', null, null, array[6]),
  ('Уборка в ванной и туалете', 'weekly', null, null, array[6]),
  ('Протереть пыль', 'weekly', null, null, array[6]),
  ('Мыть окна', 'general', 'month', 3, null),
  ('Разморозить и помыть холодильник', 'general', 'month', 3, null),
  ('Почистить духовку', 'general', 'month', 3, null),
  ('Почистить фильтры вытяжки', 'general', 'month', 3, null),
  ('Постирать шторы', 'general', 'month', 6, null),
  ('Помыть люстры и светильники', 'general', 'month', 6, null),
  ('Генеральная уборка гаража', 'general', 'month', 6, null),
  ('Перебрать гардероб и шкафы', 'general', 'month', 12, null),
  ('Сезонная уборка сада', 'general', 'month', 3, null)
on conflict (title) do nothing;

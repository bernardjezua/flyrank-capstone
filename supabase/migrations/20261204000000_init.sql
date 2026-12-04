-- Sprintwise schema. Run once in the Supabase SQL editor (or with `supabase db push`).
-- Every table has Row Level Security on: a signed-in user can only touch their own rows,
-- no matter what the browser sends. Anonymous visitors have no access at all.

-- ---------------------------------------------------------------- sprints
create table if not exists public.sprints (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  goal       text not null default '' check (char_length(goal) <= 200),
  start_date date not null,
  days       int  not null check (days between 1 and 31),
  created_at timestamptz not null default now()
);
create index if not exists sprints_user_idx on public.sprints (user_id, start_date);

-- ------------------------------------------------------------------ tasks
create table if not exists public.tasks (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sprint_id  uuid not null references public.sprints (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 120),
  status     text not null check (status in ('backlog', 'todo', 'progress', 'review', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists tasks_sprint_idx on public.tasks (sprint_id);
create index if not exists tasks_user_idx on public.tasks (user_id);

-- --------------------------------------------------------------- settings
create table if not exists public.user_settings (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sprint_days      int     not null default 5 check (sprint_days between 1 and 31),
  coach_context    boolean not null default true,
  active_sprint_id uuid    references public.sprints (id) on delete set null,
  updated_at       timestamptz not null default now()
);

-- -------------------------------------------------- Row Level Security
alter table public.sprints       enable row level security;
alter table public.tasks         enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "own sprints" on public.sprints;
create policy "own sprints" on public.sprints
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- A task must belong to the user AND sit in one of the user's own sprints.
drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.sprints s
      where s.id = sprint_id and s.user_id = (select auth.uid())
    )
  );

drop policy if exists "own settings" on public.user_settings;
create policy "own settings" on public.user_settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ------------------------------------------------- anonymous chat trial
-- Counts free assistant messages per browser cookie and per hashed IP. Only the
-- server (service role) can read or write it: RLS is on with no policies.
create table if not exists public.trial_usage (
  key        text primary key,
  count      int  not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.trial_usage enable row level security;

-- Atomically adds one use. Returns false, without counting, once p_max is reached.
create or replace function public.consume_trial(p_key text, p_max int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  c int;
begin
  insert into public.trial_usage as t (key, count)
  values (p_key, 1)
  on conflict (key) do update
    set count = t.count + 1, updated_at = now()
    where t.count < p_max
  returning t.count into c;
  return c is not null;
end;
$$;

revoke all on function public.consume_trial(text, int) from public, anon, authenticated;
grant execute on function public.consume_trial(text, int) to service_role;

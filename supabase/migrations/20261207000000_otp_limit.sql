-- Caps sign-in emails per address: at most p_max per rolling window (the app uses 5 per hour).
-- Only the server (service role) can touch it: RLS is on with no policies.
create table if not exists public.otp_usage (
  key          text primary key,
  count        int  not null default 0,
  window_start timestamptz not null default now()
);
alter table public.otp_usage enable row level security;

-- Atomically adds one request. Returns false, without counting, once p_max is reached inside
-- the window; an expired window starts again at 1.
create or replace function public.consume_otp(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  c int;
begin
  insert into public.otp_usage as t (key, count, window_start)
  values (p_key, 1, now())
  on conflict (key) do update
    set count = case
          when t.window_start < now() - make_interval(secs => p_window_seconds) then 1
          else t.count + 1
        end,
        window_start = case
          when t.window_start < now() - make_interval(secs => p_window_seconds) then now()
          else t.window_start
        end
    where t.window_start < now() - make_interval(secs => p_window_seconds)
       or t.count < p_max
  returning t.count into c;
  return c is not null;
end;
$$;

revoke all on function public.consume_otp(text, int, int) from public, anon, authenticated;
grant execute on function public.consume_otp(text, int, int) to service_role;

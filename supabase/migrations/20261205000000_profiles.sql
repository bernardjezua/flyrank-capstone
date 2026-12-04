-- Profiles: who a member is and how to address them, plus a profile picture.
-- Run after 20261204000000_init.sql, in the Supabase SQL editor (or `supabase db push`).
-- The email lives in auth.users (it is the sign-in identity), so it is not copied here.

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  full_name      text check (full_name is null or char_length(full_name) between 1 and 100),
  -- How to address them: "Sam" for "Samantha Reyes".
  preferred_name text check (preferred_name is null or char_length(preferred_name) between 1 and 60),
  gender         text check (gender in ('male', 'female', 'prefer_not_to_say')),
  birthdate      date check (birthdate is null or (birthdate <= current_date and birthdate >= date '1900-01-01')),
  -- Path inside the "avatars" bucket, always "<user id>/<file>".
  avatar_path    text check (avatar_path is null or avatar_path like user_id::text || '/%'),
  -- Set when they finish onboarding. Null means "ask them once".
  onboarded_at   timestamptz,
  updated_at     timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------- avatar storage
-- Public bucket: a picture is shown by URL in <img>, so reading needs no sign-in.
-- Writing is limited to your own folder, 2 MB, and three image types.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars: see own files" on storage.objects;
create policy "avatars: see own files" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: upload to own folder" on storage.objects;
create policy "avatars: upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: delete own files" on storage.objects;
create policy "avatars: delete own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============================================================================
-- re:2026 — Supabase Database Schema, RLS Policies, RPCs & Storage Setup
-- Run this ENTIRE script once in: Supabase Dashboard → SQL Editor → New query
-- ============================================================================

-- Ensure pgcrypto is enabled for SHA-256 hashing of owner edit tokens
create extension if not exists pgcrypto with schema extensions;

-- 1. Recaps table
create table if not exists public.recaps (
  id text primary key check (id ~ '^[a-zA-Z0-9_-]{6,64}$'),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  owner_token_hash text not null check (char_length(owner_token_hash) = 64),
  title text not null default 're:2026 — My Year, Your Story',
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index for faster lookup by visibility and updated timestamp
create index if not exists idx_recaps_visibility on public.recaps (visibility);
create index if not exists idx_recaps_updated_at on public.recaps (updated_at desc);

-- Automatically update updated_at on every row update
create or replace function public.set_recap_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_recaps_updated_at on public.recaps;
create trigger trg_recaps_updated_at
  before update on public.recaps
  for each row
  execute function public.set_recap_updated_at();

-- 2. Enable strict Row Level Security (RLS)
alter table public.recaps enable row level security;

-- Drop any old policies before recreating
drop policy if exists "Public recaps are viewable by everyone" on public.recaps;
drop policy if exists "Block direct anon inserts" on public.recaps;
drop policy if exists "Block direct anon updates" on public.recaps;
drop policy if exists "Block direct anon deletes" on public.recaps;

-- ONLY public recaps can be read directly via the publishable/anon key.
-- Private recaps are NEVER returned by direct SELECT queries.
-- Column-level GRANT omits owner_token_hash so even hashed tokens are never exposed.
grant usage on schema public to anon, authenticated;
grant select (id, visibility, title, data, created_at, updated_at) on public.recaps to anon, authenticated;

create policy "Public recaps are viewable by everyone"
  on public.recaps
  for select
  to anon, authenticated
  using (visibility = 'public');

-- Note: Direct INSERT / UPDATE / DELETE are intentionally denied for anon/authenticated.
-- All writes go through the SECURITY DEFINER RPC functions below, which verify
-- the caller's SHA-256 hashed owner_token so nobody else can overwrite or delete a recap.

-- 3. Secure RPC: Create or update a recap (verifies owner token on update)
create or replace function public.upsert_recap(
  p_id text,
  p_visibility text,
  p_owner_token text,
  p_title text,
  p_data jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_existing_hash text;
begin
  if p_id is null or p_id !~ '^[a-zA-Z0-9_-]{6,64}$' then
    raise exception 'Invalid recap ID format.';
  end if;

  if p_visibility not in ('public', 'private') then
    raise exception 'Visibility must be public or private.';
  end if;

  if p_owner_token is null or char_length(p_owner_token) < 24 then
    raise exception 'Invalid owner token.';
  end if;

  if p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'Recap data must be a valid JSON object.';
  end if;

  v_hash := encode(extensions.digest(p_owner_token, 'sha256'), 'hex');

  select owner_token_hash into v_existing_hash
    from public.recaps
   where id = p_id;

  if v_existing_hash is null then
    insert into public.recaps (id, visibility, owner_token_hash, title, data)
    values (
      p_id,
      p_visibility,
      v_hash,
      coalesce(nullif(trim(p_title), ''), 're:2026 — My Year, Your Story'),
      p_data
    );
  else
    if v_existing_hash <> v_hash then
      raise exception 'Unauthorized: owner token does not match this recap.';
    end if;

    update public.recaps
       set visibility = p_visibility,
           title = coalesce(nullif(trim(p_title), ''), title),
           data = p_data,
           updated_at = now()
     where id = p_id;
  end if;

  return jsonb_build_object(
    'id', p_id,
    'visibility', p_visibility,
    'updated_at', now()
  );
end;
$$;

-- 4. Secure RPC: Update only visibility (Public <-> Private)
create or replace function public.set_recap_visibility(
  p_id text,
  p_visibility text,
  p_owner_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_existing_hash text;
begin
  if p_visibility not in ('public', 'private') then
    raise exception 'Visibility must be public or private.';
  end if;

  v_hash := encode(extensions.digest(coalesce(p_owner_token, ''), 'sha256'), 'hex');

  select owner_token_hash into v_existing_hash
    from public.recaps
   where id = p_id;

  if v_existing_hash is null then
    raise exception 'Recap not found.';
  end if;

  if v_existing_hash <> v_hash then
    raise exception 'Unauthorized: owner token does not match this recap.';
  end if;

  update public.recaps
     set visibility = p_visibility,
         updated_at = now()
   where id = p_id;

  return jsonb_build_object('id', p_id, 'visibility', p_visibility, 'updated_at', now());
end;
$$;

-- 5. Secure RPC: Read a private recap ONLY when matching owner token is provided
create or replace function public.get_private_recap(
  p_id text,
  p_owner_token text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_row public.recaps%rowtype;
begin
  v_hash := encode(extensions.digest(coalesce(p_owner_token, ''), 'sha256'), 'hex');

  select * into v_row
    from public.recaps
   where id = p_id
     and owner_token_hash = v_hash;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'visibility', v_row.visibility,
    'title', v_row.title,
    'data', v_row.data,
    'updated_at', v_row.updated_at
  );
end;
$$;

-- 6. Secure RPC: Delete a recap (owner token required)
create or replace function public.delete_recap(
  p_id text,
  p_owner_token text
)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
  v_deleted int;
begin
  v_hash := encode(extensions.digest(coalesce(p_owner_token, ''), 'sha256'), 'hex');

  delete from public.recaps
   where id = p_id
     and owner_token_hash = v_hash;

  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

-- Grant execution of RPC functions to anon & authenticated roles
grant execute on function public.upsert_recap(text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.set_recap_visibility(text, text, text) to anon, authenticated;
grant execute on function public.get_private_recap(text, text) to anon, authenticated;
grant execute on function public.delete_recap(text, text) to anon, authenticated;

-- 7. Supabase Storage bucket for photos, videos, audio & voice notes
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recap-media',
  'recap-media',
  true,
  52428800, -- 50 MB max per file
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/x-m4a', 'audio/aac'
  ]
)
on conflict (id) do nothing;

-- Storage RLS policies for bucket `recap-media`
drop policy if exists "Public read access for recap media" on storage.objects;
drop policy if exists "Allow uploads to recap-media bucket" on storage.objects;
drop policy if exists "Allow updates inside recap-media bucket" on storage.objects;

-- Anyone with the media URL can view/stream recap media
create policy "Public read access for recap media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'recap-media');

-- Creators can upload media into their recap folder (re26-xxxxxxxx/filename.ext)
create policy "Allow uploads to recap-media bucket"
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'recap-media'
    and (storage.foldername(name))[1] ~ '^re26-[a-zA-Z0-9_-]+$'
  );

create policy "Allow updates inside recap-media bucket"
  on storage.objects
  for update
  to anon, authenticated
  using (
    bucket_id = 'recap-media'
    and (storage.foldername(name))[1] ~ '^re26-[a-zA-Z0-9_-]+$'
  );

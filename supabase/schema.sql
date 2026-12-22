-- ============================================================================
-- Voxora AI — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this script in the Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Enable UUID extension if not already enabled
create extension if not exists "pgcrypto";

-- ============================================================================
-- 2. PROFILES TABLE (1:1 with auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default '',
  target_wpm integer not null default 145 check (target_wpm between 80 and 240),
  speaking_goal text not null default 'Executive & Keynote Clarity',
  store_audio_consent boolean not null default true,
  auto_delete_days text not null default '30',
  weekly_digest boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles
  for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically update updated_at timestamp
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Automatically create a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 3. SPEECH SESSIONS TABLE (Transcripts, Metrics, Feedback)
-- ============================================================================
create table if not exists public.speech_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Speech Session',
  category text not null default 'General Practice',
  audio_path text,
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  transcript text not null default '',
  transcript_segments jsonb not null default '[]'::jsonb,
  wpm numeric(6,2) not null default 0,
  overall_score numeric(5,2) not null default 0,
  clarity_score numeric(5,2) not null default 0,
  pacing_score numeric(5,2) not null default 0,
  conciseness_score numeric(5,2) not null default 0,
  filler_count integer not null default 0,
  filler_breakdown jsonb not null default '[]'::jsonb,
  pause_stats jsonb not null default '{}'::jsonb,
  grammar_issues jsonb not null default '[]'::jsonb,
  indicators jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  pronunciation_status text not null default 'unavailable',
  created_at timestamptz not null default now()
);

create index if not exists idx_speech_sessions_user_created
  on public.speech_sessions (user_id, created_at desc);

alter table public.speech_sessions enable row level security;

create policy "Users can view their own speech sessions"
  on public.speech_sessions
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own speech sessions"
  on public.speech_sessions
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own speech sessions"
  on public.speech_sessions
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own speech sessions"
  on public.speech_sessions
  for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. PERFORMANCE RECORDS TABLE (Time-series progression snapshots)
-- ============================================================================
create table if not exists public.performance_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.speech_sessions(id) on delete cascade,
  recorded_at timestamptz not null default now(),
  overall_score numeric(5,2) not null,
  wpm numeric(6,2) not null,
  filler_count integer not null default 0,
  clarity_score numeric(5,2) not null default 0
);

create index if not exists idx_performance_records_user_date
  on public.performance_records (user_id, recorded_at desc);

alter table public.performance_records enable row level security;

create policy "Users can view their own performance records"
  on public.performance_records
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own performance records"
  on public.performance_records
  for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own performance records"
  on public.performance_records
  for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 4B. PERSONALIZED FEEDBACK TABLE (Measurable coaching recommendations)
-- ============================================================================
create table if not exists public.personalized_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null references public.speech_sessions(id) on delete cascade,
  area text not null default 'general',
  title text not null,
  impact text not null default 'Medium Impact',
  current_metric text not null default '',
  target_metric text not null default '',
  why_provided text not null default '',
  action_step text not null default '',
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_personalized_feedback_session
  on public.personalized_feedback (session_id, created_at asc);

alter table public.personalized_feedback enable row level security;

create policy "Users can view their own personalized feedback"
  on public.personalized_feedback
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own personalized feedback"
  on public.personalized_feedback
  for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own personalized feedback"
  on public.personalized_feedback
  for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 5. PRIVATE STORAGE BUCKET FOR AUDIO RECORDINGS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('speech-recordings', 'speech-recordings', false)
on conflict (id) do nothing;

-- Users can only access files inside their own folder: <user_id>/<filename>
create policy "Users can upload their own audio recordings"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read their own audio recordings"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own audio recordings"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'speech-recordings'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

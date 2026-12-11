-- FormSense Production Supabase Schema & Private Storage Policies
-- Run this in your Supabase SQL Editor (or via `supabase db push`).

create extension if not exists "pgcrypto";

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  preferred_language text not null default 'kn',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'User'), '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Documents table
create table if not exists public.documents (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  filename text not null,
  file_type text not null,
  storage_path text,
  page_count integer not null default 1,
  ocr_engine_used text,
  detected_language text default 'en',
  average_confidence numeric(4,3) default 0,
  unreadable_or_unclear boolean not null default false,
  extracted_text text,
  status text not null default 'awaiting_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.documents enable row level security;

drop policy if exists "Users manage own documents" on public.documents;
create policy "Users manage own documents"
  on public.documents for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Document Analysis table
create table if not exists public.document_analysis (
  id uuid primary key default gen_random_uuid(),
  document_id text references public.documents(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  document_title text not null,
  detected_language text,
  target_language text not null default 'kn',
  summary text,
  analysis_provider text not null default 'gemini',
  raw_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (document_id, user_id)
);

alter table public.document_analysis enable row level security;

drop policy if exists "Users manage own document analysis" on public.document_analysis;
create policy "Users manage own document analysis"
  on public.document_analysis for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Saved Explanations table
create table if not exists public.saved_explanations (
  id uuid primary key default gen_random_uuid(),
  document_id text references public.documents(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  field_id text not null,
  field_name text not null,
  simple_explanation text not null,
  kannada_explanation text not null,
  selected_language text not null default 'kn',
  selected_language_explanation text,
  example text,
  mandatory text not null default 'unknown',
  instructions text,
  common_mistakes text,
  is_bookmarked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (document_id, user_id, field_id)
);

alter table public.saved_explanations enable row level security;

drop policy if exists "Users manage own saved explanations" on public.saved_explanations;
create policy "Users manage own saved explanations"
  on public.saved_explanations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Document Checklists table
create table if not exists public.document_checklists (
  id uuid primary key default gen_random_uuid(),
  document_id text references public.documents(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  item_id text not null,
  item_name text not null,
  requirement_type text not null check (requirement_type in ('required', 'optional', 'unclear')),
  reason_from_form text,
  status text not null default 'missing' check (status in ('missing', 'available', 'pending', 'uploaded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (document_id, user_id, item_id)
);

alter table public.document_checklists enable row level security;

drop policy if exists "Users manage own document checklists" on public.document_checklists;
create policy "Users manage own document checklists"
  on public.document_checklists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. User Preferences table
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_language text not null default 'kn',
  theme text not null default 'light',
  high_contrast boolean not null default false,
  font_scale text not null default 'normal',
  store_documents_consent boolean not null default false,
  completed_steps_by_doc jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "Users manage own preferences" on public.user_preferences;
create policy "Users manage own preferences"
  on public.user_preferences for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Private Storage Bucket for sensitive uploaded documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'formsense-documents',
  'formsense-documents',
  false,
  15728640,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = 15728640,
    allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];

drop policy if exists "Users upload own private documents" on storage.objects;
create policy "Users upload own private documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'formsense-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users read own private documents" on storage.objects;
create policy "Users read own private documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'formsense-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own private documents" on storage.objects;
create policy "Users delete own private documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'formsense-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Lodha Inspiro Web setup bundle
-- Compiled from the SQL files supplied with the Flutter project plus the folder setup migration.
-- Review each section against your live Supabase schema before running.
-- The messaging migration alters an existing messages table; it does not create chats/messages.
-- The source package does not include full base schemas for chats, messages, announcements or recordings.
-- Some original policies may require manual removal before rerunning their source migration.


-- ============================================================
-- SOURCE FILE: supabase_notebooks_schema.sql
-- ============================================================

-- Lodha Inspiro Notebooks schema
-- Safe to run more than once. Notebook data is private to authenticated owners.

create extension if not exists "uuid-ossp";

create table if not exists public.notebooks (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled notebook',
  summary text,
  created_at timestamptz not null default now()
);

create table if not exists public.notebook_sources (
  id uuid primary key default uuid_generate_v4(),
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  title text not null,
  mime_type text not null default 'text/plain',
  text_content text,
  base64_data text,
  created_at timestamptz not null default now()
);

create table if not exists public.notebook_messages (
  id uuid primary key default uuid_generate_v4(),
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  is_user boolean not null default true,
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notebook_notes (
  id uuid primary key default uuid_generate_v4(),
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  title text not null default 'Untitled note',
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notebooks enable row level security;
alter table public.notebook_sources enable row level security;
alter table public.notebook_messages enable row level security;
alter table public.notebook_notes enable row level security;

-- Re-runnable policy definitions. Only signed-in users receive table access.
drop policy if exists "Users manage their own notebooks" on public.notebooks;
drop policy if exists "Users manage sources in their own notebooks" on public.notebook_sources;
drop policy if exists "Users manage messages in their own notebooks" on public.notebook_messages;
drop policy if exists "Users manage notes in their own notebooks" on public.notebook_notes;

create policy "Users manage their own notebooks"
  on public.notebooks
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Users manage sources in their own notebooks"
  on public.notebook_sources
  for all
  to authenticated
  using (exists (
    select 1
    from public.notebooks
    where notebooks.id = notebook_sources.notebook_id
      and notebooks.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1
    from public.notebooks
    where notebooks.id = notebook_sources.notebook_id
      and notebooks.owner_id = (select auth.uid())
  ));

create policy "Users manage messages in their own notebooks"
  on public.notebook_messages
  for all
  to authenticated
  using (exists (
    select 1
    from public.notebooks
    where notebooks.id = notebook_messages.notebook_id
      and notebooks.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1
    from public.notebooks
    where notebooks.id = notebook_messages.notebook_id
      and notebooks.owner_id = (select auth.uid())
  ));

create policy "Users manage notes in their own notebooks"
  on public.notebook_notes
  for all
  to authenticated
  using (exists (
    select 1
    from public.notebooks
    where notebooks.id = notebook_notes.notebook_id
      and notebooks.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1
    from public.notebooks
    where notebooks.id = notebook_notes.notebook_id
      and notebooks.owner_id = (select auth.uid())
  ));

revoke all on public.notebooks, public.notebook_sources, public.notebook_messages, public.notebook_notes from anon;
grant select, insert, update, delete on public.notebooks, public.notebook_sources, public.notebook_messages, public.notebook_notes to authenticated;

create index if not exists notebooks_owner_created_idx
  on public.notebooks(owner_id, created_at desc);

create index if not exists notebook_sources_notebook_created_idx
  on public.notebook_sources(notebook_id, created_at);

create index if not exists notebook_messages_notebook_created_idx
  on public.notebook_messages(notebook_id, created_at);

create index if not exists notebook_notes_notebook_updated_idx
  on public.notebook_notes(notebook_id, updated_at desc);

-- Binary sources are kept inline for the current prototype. Move large files
-- to Supabase Storage before allowing very large uploads.




-- ============================================================
-- SOURCE FILE: supabase_classroom_schema.sql
-- ============================================================

create table if not exists classroom_courses (
  id uuid primary key default uuid_generate_v4(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  section text,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists classroom_assignments (
  id uuid primary key default uuid_generate_v4(),
  course_id uuid not null references classroom_courses(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists classroom_submissions (
  id uuid primary key default uuid_generate_v4(),
  assignment_id uuid not null references classroom_assignments(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  text text,
  submitted_at timestamptz,
  returned_at timestamptz,
  unique (assignment_id, student_id)
);

alter table classroom_courses enable row level security;
alter table classroom_assignments enable row level security;
alter table classroom_submissions enable row level security;

create policy "Teachers manage their courses"
  on classroom_courses for all
  using (auth.uid() = teacher_id)
  with check (auth.uid() = teacher_id);

create policy "Authenticated users can read courses"
  on classroom_courses for select
  using (auth.uid() is not null);

create policy "Authenticated users can read assignments"
  on classroom_assignments for select
  using (auth.uid() is not null);

create policy "Students manage their submissions"
  on classroom_submissions for all
  using (auth.uid() = student_id)
  with check (auth.uid() = student_id);

create index if not exists classroom_assignments_course_id_idx
  on classroom_assignments(course_id);

create index if not exists classroom_submissions_assignment_id_idx
  on classroom_submissions(assignment_id);




-- ============================================================
-- SOURCE FILE: 20260908150000_add_file_manager_storage.sql
-- ============================================================

create table if not exists public.file_manager_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  storage_path text not null unique,
  extension text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  category text not null default 'other' check (category in ('school_work','personal','ai_work','notebook_notes','documents','images','other')),
  visibility text not null default 'personal' check (visibility in ('personal','school')),
  ai_supported boolean not null default false,
  content_text text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.file_manager_files enable row level security;

create index if not exists file_manager_files_owner_idx on public.file_manager_files(owner_id, created_at desc);
create index if not exists file_manager_files_category_idx on public.file_manager_files(category, created_at desc);

create policy "file_manager_select_own_or_school"
on public.file_manager_files for select to authenticated
using (visibility = 'school' or owner_id = auth.uid());

create policy "file_manager_insert_own"
on public.file_manager_files for insert to authenticated
with check (
  owner_id = auth.uid()
  and (visibility = 'personal' or coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher')
);

create policy "file_manager_update_own_or_teacher_school"
on public.file_manager_files for update to authenticated
using (owner_id = auth.uid() or (visibility = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'))
with check (owner_id = auth.uid() or (visibility = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'));

create policy "file_manager_delete_own_or_teacher_school"
on public.file_manager_files for delete to authenticated
using (owner_id = auth.uid() or (visibility = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'));

insert into storage.buckets (id, name, public)
values ('file-manager', 'file-manager', false)
on conflict (id) do nothing;

create policy "file_manager_storage_select"
on storage.objects for select to authenticated
using (
  bucket_id = 'file-manager'
  and (name like 'school/%' or (storage.foldername(name))[1] = auth.uid()::text)
);

create policy "file_manager_storage_insert_own_or_teacher_school"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'file-manager'
  and ((storage.foldername(name))[1] = auth.uid()::text
    or ((storage.foldername(name))[1] = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'))
);

create policy "file_manager_storage_update_own_or_teacher_school"
on storage.objects for update to authenticated
using (
  bucket_id = 'file-manager'
  and ((storage.foldername(name))[1] = auth.uid()::text
    or ((storage.foldername(name))[1] = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'))
)
with check (
  bucket_id = 'file-manager'
  and ((storage.foldername(name))[1] = auth.uid()::text
    or ((storage.foldername(name))[1] = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'))
);

create policy "file_manager_storage_delete_own_or_teacher_school"
on storage.objects for delete to authenticated
using (
  bucket_id = 'file-manager'
  and ((storage.foldername(name))[1] = auth.uid()::text
    or ((storage.foldername(name))[1] = 'school' and coalesce((auth.jwt() -> 'user_metadata' ->> 'role'), '') = 'teacher'))
);

create or replace function public.set_file_manager_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists file_manager_files_updated_at on public.file_manager_files;
create trigger file_manager_files_updated_at
before update on public.file_manager_files
for each row execute function public.set_file_manager_updated_at();




-- ============================================================
-- SOURCE FILE: file_manager_folders_setup.sql
-- ============================================================

-- Lodha Inspiro Web: folder metadata setup
-- Safe to run more than once. Review existing project policies first.

create table if not exists public.file_manager_folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  parent_id uuid references public.file_manager_folders(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.file_manager_files
  add column if not exists folder_id uuid references public.file_manager_folders(id) on delete set null;

create index if not exists file_manager_folders_owner_parent_idx
  on public.file_manager_folders(owner_id, parent_id, name);

create index if not exists file_manager_files_folder_id_idx
  on public.file_manager_files(folder_id);

alter table public.file_manager_folders enable row level security;

drop policy if exists "file_manager_folders_select_own" on public.file_manager_folders;
drop policy if exists "file_manager_folders_insert_own" on public.file_manager_folders;
drop policy if exists "file_manager_folders_update_own" on public.file_manager_folders;
drop policy if exists "file_manager_folders_delete_own" on public.file_manager_folders;

create policy "file_manager_folders_select_own"
  on public.file_manager_folders for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "file_manager_folders_insert_own"
  on public.file_manager_folders for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "file_manager_folders_update_own"
  on public.file_manager_folders for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "file_manager_folders_delete_own"
  on public.file_manager_folders for delete to authenticated
  using (owner_id = (select auth.uid()));

grant select, insert, update, delete on public.file_manager_folders to authenticated;




-- ============================================================
-- SOURCE FILE: supabase_messaging_schema.sql
-- ============================================================

alter table messages
  add column if not exists reply_to_message_id uuid references messages(id) on delete set null,
  add column if not exists reactions jsonb not null default '{}'::jsonb,
  add column if not exists edited_at timestamptz,
  add column if not exists deleted_at timestamptz;

create index if not exists messages_reply_to_message_id_idx
  on messages(reply_to_message_id);

create index if not exists messages_chat_created_at_idx
  on messages(chat_id, created_at);

create or replace function prevent_message_owner_changes()
returns trigger
language plpgsql
as $$
begin
  if new.sender_id <> old.sender_id or new.chat_id <> old.chat_id then
    raise exception 'message ownership fields cannot be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists messages_protect_owner_fields on messages;
create trigger messages_protect_owner_fields
before update on messages
for each row execute function prevent_message_owner_changes();




-- ============================================================
-- SOURCE FILE: supabase_security_hardening.sql
-- ============================================================

-- Lodha Inspiro backend security hardening
-- Target Supabase project: Arijitsharmawebs's Project
-- These definitions are safe to re-run and preserve the existing app behavior.

create or replace function public.check_email_exists(lookup_email text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  return exists (select 1 from auth.users where email = lookup_email);
end;
$$;

create or replace function public.prevent_message_owner_changes()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.sender_id <> old.sender_id or new.chat_id <> old.chat_id then
    raise exception 'message ownership fields cannot be changed';
  end if;
  return new;
end;
$$;


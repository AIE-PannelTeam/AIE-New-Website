-- AIE: public data needed by the Home page (Prompt 01) and shared layout.
-- Tables: user_roles, settings, branches, levels, streams, exams, skill_courses, notices.
-- RLS: anyone may READ published/active rows; only staff with the admin role may write.
-- Enquiries, DPP, results etc. come in their own migrations.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- roles
create type public.app_role as enum ('admin', 'counsellor', 'faculty', 'student');

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

alter table public.user_roles enable row level security;

-- security definer so policies can call it without recursive RLS checks
create or replace function public.has_role(r public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = r
  );
$$;

revoke all on function public.has_role(public.app_role) from public;
grant execute on function public.has_role(public.app_role) to authenticated, anon;

create policy "users read own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "admins manage roles" on public.user_roles
  for all to authenticated using (public.has_role('admin')) with check (public.has_role('admin'));

-- ---------------------------------------------------------------- updated_at helper
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- settings (single row)
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  phones text[] not null default '{}',
  whatsapp text,
  email text,
  address text,
  social jsonb not null default '{}'::jsonb,
  since_year smallint check (since_year between 1950 and 2100),
  default_stage text not null default 'diploma'
    check (default_stage in ('class10', 'intermediate', 'diploma', 'be', 'skill')),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- branches
create table public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  map_url text,
  phone text,
  timings text,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- programme tree
create table public.levels (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.streams (
  id uuid primary key default gen_random_uuid(),
  level_id uuid not null references public.levels (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (level_id, slug)
);
create index streams_level_idx on public.streams (level_id);

-- ---------------------------------------------------------------- entrance exams
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  exam_date date,          -- null = "Date to be announced"
  fee numeric(10, 2),      -- null = "Fee on request"
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- job-skill courses
create table public.skill_courses (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  name text not null,
  days smallint check (days > 0),
  fee numeric(10, 2),
  syllabus_by_week jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (department, name)
);

-- ---------------------------------------------------------------- notices (Home board)
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('new_batch', 'result', 'test', 'event')),
  title text not null check (char_length(title) between 3 and 80),
  date date,
  status text not null default 'open' check (status in ('open', 'live', 'soon', 'closed')),
  link text check (link is null or link ~ '^(https://|/)'),
  publish_from timestamptz,
  publish_to timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (publish_to is null or publish_from is null or publish_to > publish_from)
);
create index notices_board_idx on public.notices (created_at desc) where status <> 'closed';

-- ---------------------------------------------------------------- triggers + RLS
do $$
declare t text;
begin
  foreach t in array array['settings','branches','levels','streams','exams','skill_courses','notices'] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "admins write %1$s" on public.%1$I for all to authenticated using (public.has_role(''admin'')) with check (public.has_role(''admin''))', t);
  end loop;
end $$;

-- public reads
create policy "public reads settings" on public.settings for select to anon, authenticated using (true);
create policy "public reads active branches" on public.branches for select to anon, authenticated using (active or public.has_role('admin'));
create policy "public reads active levels" on public.levels for select to anon, authenticated using (active or public.has_role('admin'));
create policy "public reads active streams" on public.streams for select to anon, authenticated using (active or public.has_role('admin'));
create policy "public reads active exams" on public.exams for select to anon, authenticated using (active or public.has_role('admin'));
create policy "public reads active skill courses" on public.skill_courses for select to anon, authenticated using (active or public.has_role('admin'));
create policy "public reads published notices" on public.notices for select to anon, authenticated using (
  public.has_role('admin')
  or (
    status <> 'closed'
    and (publish_from is null or publish_from <= now())
    and (publish_to is null or publish_to >= now())
  )
);

-- Only these privileges exist for the public roles; RLS narrows them further.
revoke all on public.settings, public.branches, public.levels, public.streams,
  public.exams, public.skill_courses, public.notices from anon;
grant select on public.settings, public.branches, public.levels, public.streams,
  public.exams, public.skill_courses, public.notices to anon;

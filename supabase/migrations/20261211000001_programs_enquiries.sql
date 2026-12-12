-- AIE: Programs page (Prompt 02). Subjects + fees, batches, and enquiries.
-- Public may READ active subjects / batches. Enquiries: the public can only
-- SUBMIT through submit_enquiry() and can never read the table.

-- ---------------------------------------------------------------- branch slug (URL ?b=)
alter table public.branches add column slug text unique check (slug ~ '^[a-z0-9-]+$');

-- ---------------------------------------------------------------- subjects + fees
-- id is a small number so a shared link stays short: ?s=12,15
create table public.subjects (
  id bigint generated always as identity primary key,
  stream_id uuid not null references public.streams (id) on delete cascade,
  semester smallint check (semester between 1 and 8), -- null = every semester / not semester-based
  name text not null check (char_length(name) between 2 and 80),
  batch_days smallint check (batch_days > 0),         -- null = hidden
  fee numeric(10, 2) check (fee >= 0),                -- null = "Fee on request"
  fee_unit text not null default 'per_subject'
    check (fee_unit in ('per_subject', 'per_month', 'full_course')),
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create index subjects_stream_idx on public.subjects (stream_id) where active;

-- ---------------------------------------------------------------- batches (timings per branch)
create table public.batches (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('night', 'day_forwarding', 'job_skill', 'entrance')),
  branch_id uuid not null references public.branches (id) on delete cascade,
  level_id uuid references public.levels (id) on delete cascade,   -- null = every level
  stream_id uuid references public.streams (id) on delete cascade, -- null = every stream of the level
  start_date date,
  days smallint check (days > 0),
  time text,
  seats smallint check (seats >= 0),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create index batches_branch_idx on public.batches (branch_id) where active;

-- ---------------------------------------------------------------- enquiries
create sequence public.enquiry_no_seq;

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,                      -- AIE-YYYY-NNNN, shown to the student
  name text not null check (char_length(name) between 2 and 80),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  level text,
  stream text,
  semester smallint,
  interest text check (char_length(interest) <= 300),
  subjects jsonb not null default '[]'::jsonb          -- ticket snapshot: [{id, name, fee, unit}]
    check (jsonb_typeof(subjects) = 'array' and jsonb_array_length(subjects) <= 40),
  timing text check (timing in ('night', 'day_forwarding', 'job_skill', 'entrance')),
  branch_id uuid references public.branches (id) on delete set null,
  ticket_code text,
  channel text not null default 'form' check (channel in ('whatsapp', 'callback', 'form')),
  source_page text,
  is_minor boolean not null default false,
  guardian_name text check (char_length(guardian_name) <= 80),
  guardian_mobile text check (guardian_mobile ~ '^[6-9][0-9]{9}$'),
  consent_at timestamptz not null,
  consent_version text not null,
  -- guardian OTP verification lands here later (DPDP verifiable consent)
  guardian_verified_at timestamptz,
  status text not null default 'new' check (status in ('new', 'called', 'demo', 'joined', 'lost')),
  assigned_to uuid references auth.users (id) on delete set null,
  follow_up_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_minor or (guardian_name is not null and guardian_mobile is not null))
);
create index enquiries_status_idx on public.enquiries (status, created_at desc);
create index enquiries_mobile_idx on public.enquiries (mobile, created_at desc);

-- ---------------------------------------------------------------- triggers + RLS
create trigger subjects_touch before update on public.subjects for each row execute function public.touch_updated_at();
create trigger batches_touch before update on public.batches for each row execute function public.touch_updated_at();
create trigger enquiries_touch before update on public.enquiries for each row execute function public.touch_updated_at();

alter table public.subjects enable row level security;
alter table public.batches enable row level security;
alter table public.enquiries enable row level security;

create policy "admins write subjects" on public.subjects for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "admins write batches" on public.batches for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads active subjects" on public.subjects for select to anon, authenticated
  using (active or public.has_role('admin'));
create policy "public reads active batches" on public.batches for select to anon, authenticated
  using (active or public.has_role('admin'));

-- Enquiries: staff only. No policy for anon at all.
create policy "staff read enquiries" on public.enquiries for select to authenticated
  using (public.has_role('admin') or public.has_role('counsellor'));
create policy "staff update enquiries" on public.enquiries for update to authenticated
  using (public.has_role('admin') or public.has_role('counsellor'))
  with check (public.has_role('admin') or public.has_role('counsellor'));
create policy "admins delete enquiries" on public.enquiries for delete to authenticated
  using (public.has_role('admin'));

revoke all on public.subjects, public.batches, public.enquiries from anon;
grant select on public.subjects, public.batches to anon;
revoke all on sequence public.enquiry_no_seq from anon, authenticated;

-- ---------------------------------------------------------------- submit_enquiry()
-- The ONLY way the public adds an enquiry. Runs as the owner so it can number
-- the row and return the public id, while anon still cannot read the table.
-- Per-mobile limit: at most 3 enquiries in 10 minutes.
create or replace function public.submit_enquiry(p jsonb)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mobile text := p ->> 'mobile';
  v_recent int;
  v_public_id text;
  v_branch uuid;
begin
  select count(*) into v_recent
  from public.enquiries
  where mobile = v_mobile and created_at > now() - interval '10 minutes';
  if v_recent >= 3 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  if p ? 'branch_slug' then
    select id into v_branch from public.branches where slug = p ->> 'branch_slug' and active;
  end if;

  v_public_id := 'AIE-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-'
    || lpad(nextval('public.enquiry_no_seq')::text, 4, '0');

  insert into public.enquiries (
    public_id, name, mobile, level, stream, semester, interest, subjects, timing, branch_id,
    ticket_code, channel, source_page, is_minor, guardian_name, guardian_mobile, consent_at, consent_version
  ) values (
    v_public_id,
    btrim(p ->> 'name'),
    v_mobile,
    p ->> 'level',
    p ->> 'stream',
    nullif(p ->> 'semester', '')::smallint,
    nullif(btrim(p ->> 'interest'), ''),
    coalesce(p -> 'subjects', '[]'::jsonb),
    p ->> 'timing',
    v_branch,
    p ->> 'ticket_code',
    coalesce(p ->> 'channel', 'form'),
    p ->> 'source_page',
    coalesce((p ->> 'is_minor')::boolean, false),
    nullif(btrim(p ->> 'guardian_name'), ''),
    nullif(p ->> 'guardian_mobile', ''),
    now(),
    p ->> 'consent_version'
  );

  return v_public_id;
end;
$$;

revoke all on function public.submit_enquiry(jsonb) from public;
grant execute on function public.submit_enquiry(jsonb) to anon, authenticated;

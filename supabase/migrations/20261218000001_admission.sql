-- AIE: Admission & Contact page (Prompt 09). Run after 20261217. Safe to run twice.
--
-- WHAT THE OFFICE CAN FILL (Supabase -> Table Editor)
--   settings.callback_time  e.g.  24 hours           -> "Our counsellor will call within 24 hours."  Empty = "will call you soon."
--   settings.demo_slot      e.g.  Saturday, 5 pm     -> shows "Demo class: Saturday, 5 pm" after sending. Empty = hidden.
--   branches                address, phone, timings, map_url (Google Maps link). Empty = that line is hidden.
--   faqs                    write the answer, then tick published. No published answers = no FAQ section.
--
-- WHERE NEW ENQUIRIES ARE: Table Editor -> enquiries (newest: sort by created_at).

-- ---------------------------------------------------------------- settings
alter table public.settings
  add column if not exists callback_time text check (char_length(callback_time) between 1 and 40),
  add column if not exists demo_slot text check (char_length(demo_slot) between 1 and 80);

-- ---------------------------------------------------------------- Mehdipatnam: in the design and in Prompt 09.
-- No address yet, so its card shows only the phone number. This also adds it to the branch choice on Programs.
update public.branches set active = true where slug = 'mehdipatnam';

-- ---------------------------------------------------------------- questions and answers
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null unique check (char_length(question) between 5 and 160),
  answer text check (char_length(answer) between 2 and 800),
  sort_order int not null default 0,
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  check (not published or answer is not null)
);

drop trigger if exists faqs_touch on public.faqs;
create trigger faqs_touch before update on public.faqs for each row execute function public.touch_updated_at();

alter table public.faqs enable row level security;
drop policy if exists "admins write faqs" on public.faqs;
create policy "admins write faqs" on public.faqs for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
drop policy if exists "public reads published faqs" on public.faqs;
create policy "public reads published faqs" on public.faqs for select to anon, authenticated
  using (published or public.has_role('admin'));
revoke all on public.faqs from anon;
grant select on public.faqs to anon;

-- questions only: the office writes the answers
insert into public.faqs (question, sort_order) values
  ('How much are the fees?', 1),
  ('What are the class timings?', 2),
  ('Can I attend a demo class first?', 3),
  ('Which documents do I need for admission?', 4),
  ('Will I get a certificate?', 5),
  ('What is the refund policy?', 6)
on conflict (question) do nothing;

-- ---------------------------------------------------------------- send_enquiry()
-- Replaces the inside of submit_enquiry() for every form on the site:
--   * same mobile + same name + same request within 24 hours: no new row, the old number comes back
--     (the name is checked too, so two children on one parent's phone both get a row)
--   * at most 3 new enquiries per mobile in 24 hours
-- Returns {"publicId": "AIE-2026-0001", "duplicate": false}.
create or replace function public.send_enquiry(p jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mobile text := p ->> 'mobile';
  v_name text := btrim(p ->> 'name');
  v_interest text := nullif(btrim(p ->> 'interest'), '');
  v_public_id text;
  v_branch uuid;
begin
  -- two taps at the same moment wait for each other
  perform pg_advisory_xact_lock(hashtextextended('enquiry:' || coalesce(v_mobile, ''), 0));

  select public_id into v_public_id
  from public.enquiries
  where mobile = v_mobile
    and lower(name) = lower(v_name)
    and interest is not distinct from v_interest
    and created_at > now() - interval '24 hours'
  order by created_at desc
  limit 1;
  if v_public_id is not null then
    return jsonb_build_object('publicId', v_public_id, 'duplicate', true);
  end if;

  if (select count(*) from public.enquiries
      where mobile = v_mobile and created_at > now() - interval '24 hours') >= 3 then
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
    v_name,
    v_mobile,
    p ->> 'level',
    p ->> 'stream',
    nullif(p ->> 'semester', '')::smallint,
    v_interest,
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

  return jsonb_build_object('publicId', v_public_id, 'duplicate', false);
end;
$$;

revoke all on function public.send_enquiry(jsonb) from public;
grant execute on function public.send_enquiry(jsonb) to anon, authenticated;

-- the old name keeps working, with the same new rules
create or replace function public.submit_enquiry(p jsonb)
returns text
language sql
volatile
security definer
set search_path = ''
as $$ select public.send_enquiry(p) ->> 'publicId' $$;

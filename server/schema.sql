-- Certificates for the VA Training.
-- Run this once in your database: Neon > SQL Editor > paste > Run.
-- Safe to run again: it only creates what is missing.

-- Settings you can change from the admin page (/admin).
create table if not exists settings (
  key text primary key,
  value text not null
);
insert into settings (key, value) values
  ('pass_mark', '70'),
  ('cohort', 'January 2027'),
  ('course_name', 'Virtual Assistant Training')
on conflict (key) do nothing;

-- Every final exam submission, pass or fail (sent by the Google Forms quiz).
create table if not exists exam_attempts (
  id bigint generated always as identity primary key,
  response_id text not null unique,          -- Google Forms response ID, so a resend is not counted twice
  email text not null,
  full_name text not null,                   -- as the student typed and confirmed it
  name_confirmed boolean not null default false,
  score numeric not null,
  max_score numeric not null check (max_score > 0),
  percent numeric not null,
  pass_mark numeric not null,                -- the pass mark when they sat it
  passed boolean not null,
  cohort text not null,
  submitted_at timestamptz not null,
  dismissed boolean not null default false,  -- hidden from "waiting for approval" without issuing
  created_at timestamptz not null default now()
);
create index if not exists exam_attempts_email_idx on exam_attempts (lower(email));

-- One counter per year, for sequential IDs like VH-2027-0014.
create table if not exists certificate_counters (
  year int primary key,
  last_number int not null
);

create table if not exists certificates (
  id text primary key,                       -- VH-YYYY-NNNN
  attempt_id bigint not null unique references exam_attempts (id),
  email text not null,
  full_name text not null,
  course text not null,
  cohort text not null,
  completed_on date not null,
  score_percent numeric not null,
  download_token text not null unique,       -- secret part of the student's download link
  status text not null default 'valid' check (status in ('valid', 'revoked')),
  revoked_reason text,
  revoked_at timestamptz,
  name_history jsonb not null default '[]',  -- earlier names, when reissued with a correction
  emailed_at timestamptz,
  issued_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists certificates_email_idx on certificates (lower(email));

-- Hands out the next certificate ID for a year, safely even if two are issued at once.
create or replace function next_certificate_id(y int) returns text
language plpgsql as $$
declare n int;
begin
  insert into certificate_counters (year, last_number) values (y, 1)
  on conflict (year) do update set last_number = certificate_counters.last_number + 1
  returning last_number into n;
  return 'VH-' || y || '-' || lpad(n::text, 4, '0');
end $$;

-- Lock the tables: if the database ever has public API keys (as Supabase does),
-- they get no access at all.
-- Only the website's server (DATABASE_URL) can read or write them.
alter table settings enable row level security;
alter table exam_attempts enable row level security;
alter table certificate_counters enable row level security;
alter table certificates enable row level security;
revoke execute on function next_certificate_id(int) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on settings, exam_attempts, certificate_counters, certificates from anon, authenticated;
  end if;
end $$;

-- Maa Calling: database setup for Supabase.
--
-- Paste this whole file into the SQL Editor and press Run.
-- It is safe to run again: nothing that exists is changed or removed.
--
-- Everything here is reached only by the app's server, with the secret key.
-- Row Level Security is on and no policies are written, so the publishable
-- key that ships to browsers can read and write nothing.
--
-- Every row carries a "line": the family line it belongs to. A visitor to the
-- public demo gets a line of their own, so nobody sees or hears anyone else's
-- messages.

-- Words from home: one row for each voice message an elder leaves.
create table if not exists public.words (
  id          text primary key,
  line        text not null,
  from_id     text not null,
  arrived_at  timestamptz not null,
  audio_type  text,
  record      jsonb not null
);
create index if not exists words_line_arrived on public.words (line, arrived_at desc);

-- Real calls between two people. The only thing the dashboard counts.
create table if not exists public.calls (
  id       text primary key,
  line     text not null,
  with_id  text not null,
  minutes  integer not null check (minutes between 1 and 600),
  at       timestamptz not null
);
create index if not exists calls_line_at on public.calls (line, at desc);

-- Replies the family sends home: what they wrote, and the same in the
-- elder's language as the operator will read it.
create table if not exists public.replies (
  id         text primary key,
  line       text not null,
  to_id      text not null,
  body       text not null,
  spoken     text not null,
  at         timestamptz not null,
  delivered  boolean not null default false
);
create index if not exists replies_line_at on public.replies (line, at desc);

-- The credit ledger: every paid Sarvam call, so the daily cap and the reserve
-- hold on every server at once.
create table if not exists public.ledger (
  id       bigint generated always as identity primary key,
  at       timestamptz not null,
  day      date not null,
  product  text not null,
  model    text,
  units    numeric not null,
  unit     text not null,
  credits  numeric not null check (credits >= 0),
  note     text
);
create index if not exists ledger_day on public.ledger (day);

alter table public.words   enable row level security;
alter table public.calls   enable row level security;
alter table public.replies enable row level security;
alter table public.ledger  enable row level security;

revoke all on public.words, public.calls, public.replies, public.ledger from anon, authenticated;
grant all on public.words, public.calls, public.replies, public.ledger to service_role;

-- What has been spent in all, and on one day, in a single round trip.
create or replace function public.ledger_totals(for_day date)
returns table (total numeric, today numeric)
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(credits), 0),
         coalesce(sum(credits) filter (where day = for_day), 0)
  from public.ledger
$$;

revoke all on function public.ledger_totals(date) from public, anon, authenticated;
grant execute on function public.ledger_totals(date) to service_role;

-- Voice clips live in a private bucket. Only the app's server can read them,
-- and it passes a clip on only to the line it belongs to.
insert into storage.buckets (id, name, public)
values ('voice', 'voice', false)
on conflict (id) do nothing;

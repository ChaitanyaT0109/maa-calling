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

-- ---------------------------------------------------------------------------
-- Families of their own (26 Dec 2026): who is in a family, how each device got
-- in, the calls they promised and the things an elder said she needs.
--
-- A family's id is its line, so the words, calls and replies above need no
-- change. Nothing here holds a password, an email or a token: Google's account
-- id, invite links and sessions are kept only as SHA-256 hashes.
-- ---------------------------------------------------------------------------

create table if not exists public.accounts (
  id          text primary key,
  google_sub  text unique,                 -- hash of Google's account id
  name        text not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.families (
  id          text primary key,            -- the family's line
  name        text not null,
  created_by  text references public.accounts (id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  id          text primary key,
  family_id   text not null references public.families (id) on delete cascade,
  role        text not null check (role in ('elder', 'family')),
  organiser   boolean not null default false,
  account_id  text references public.accounts (id) on delete set null,
  record      jsonb not null,              -- name, language, place, kin, phone if given
  created_at  timestamptz not null default now()
);
create index if not exists members_family on public.members (family_id);

create table if not exists public.invites (
  token_hash  text primary key,
  family_id   text not null references public.families (id) on delete cascade,
  member_id   text references public.members (id) on delete cascade,   -- null on an "ask to join" link
  kind        text not null check (kind in ('personal', 'group')),
  expires_at  timestamptz not null,
  used_at     timestamptz,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists invites_family on public.invites (family_id);

create table if not exists public.join_requests (
  id          text primary key,
  family_id   text not null references public.families (id) on delete cascade,
  name        text not null,
  kin         text,
  token_hash  text not null,               -- the waiting device, hashed
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  accepted    boolean
);
create index if not exists join_requests_family on public.join_requests (family_id);

create table if not exists public.sessions (
  token_hash    text primary key,
  family_id     text references public.families (id) on delete cascade,   -- null: signed in, no family yet
  member_id     text references public.members (id) on delete cascade,
  account_id    text references public.accounts (id) on delete cascade,
  device        text,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  revoked_at    timestamptz
);
create index if not exists sessions_family on public.sessions (family_id);

-- A promise to call, shown as a booking slip. family_id is a line, so the
-- sample family (which has no row in families) can make promises too.
create table if not exists public.promises (
  id          text primary key,
  family_id   text not null,
  by_member   text not null,
  to_member   text not null,
  at          timestamptz not null,
  said        text,
  status      text not null default 'open' check (status in ('open', 'kept', 'missed', 'cancelled')),
  word_id     text,
  call_id     text,
  created_at  timestamptz not null default now()
);
create index if not exists promises_family_at on public.promises (family_id, at desc);

-- Something an elder said she needs, read out of her message.
create table if not exists public.needs (
  id           text primary key,
  family_id    text not null,
  from_member  text not null,
  text         jsonb not null,
  word_id      text,
  done_at      timestamptz,
  done_by      text,
  created_at   timestamptz not null default now()
);
create index if not exists needs_family on public.needs (family_id, created_at desc);

alter table public.replies add column if not exists from_id      text;
alter table public.replies add column if not exists heard_at     timestamptz;
alter table public.replies add column if not exists held_reason  text;

alter table public.accounts      enable row level security;
alter table public.families      enable row level security;
alter table public.members       enable row level security;
alter table public.invites       enable row level security;
alter table public.join_requests enable row level security;
alter table public.sessions      enable row level security;
alter table public.promises      enable row level security;
alter table public.needs         enable row level security;

revoke all on public.accounts, public.families, public.members, public.invites,
  public.join_requests, public.sessions, public.promises, public.needs
  from anon, authenticated;
grant all on public.accounts, public.families, public.members, public.invites,
  public.join_requests, public.sessions, public.promises, public.needs
  to service_role;

-- ---------------------------------------------------------------------------
-- Booking slips and asking to join (27 Dec 2026). Two small columns. The app
-- works without them: a slip then cannot say when she heard the promise, and
-- someone who asks to join starts in English.
-- ---------------------------------------------------------------------------
alter table public.promises      add column if not exists reply_id text;
alter table public.join_requests add column if not exists lang     text;

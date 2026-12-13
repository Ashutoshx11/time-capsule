-- Everything lives in its own schema. On Supabase this keeps the tables out of
-- the auto-generated public API, and row level security (enabled below with no
-- policies) blocks the anon and authenticated roles even if it gets exposed.
create schema if not exists capsule;

-- The database keeps its own copy of the two dates, so a bug in the app cannot
-- accept a late letter or read an early one.
create or replace function capsule.clock() returns timestamptz
  language sql volatile as $$ select now() $$;
create or replace function capsule.closes_at() returns timestamptz
  language sql immutable as $$ select '2027-01-01 00:00:00+00'::timestamptz $$;
create or replace function capsule.opens_at() returns timestamptz
  language sql immutable as $$ select '2028-01-01 00:00:00+00'::timestamptz $$;

create sequence capsule.letter_number;

create table capsule.letters (
  id              uuid primary key,
  number          bigint not null unique default nextval('capsule.letter_number'),
  -- Used by the share card. Given to the author.
  share_id        text not null unique,
  -- Used by the 2028 archive. Never given out before then, and never shown
  -- beside the number, so a share card cannot be traced to a letter.
  slug            text not null unique,
  idempotency_key uuid not null unique,
  request_mac     text not null,
  ticket_id       text not null unique,
  token_hash      text not null unique,
  -- AES-256-GCM over { name, message }. Null once withdrawn.
  body            bytea,
  key_id          text,
  country         char(2),
  category        text check (category in ('dream','regret','prediction','ambition','memory','promise','humanity')),
  status          text not null default 'pending' check (status in ('pending','approved','rejected','withdrawn')),
  flags           text[] not null default '{}',
  -- Set when a keeper clears a reported letter, so reports cannot hide it again.
  cleared         boolean not null default false,
  sealed_at       timestamptz not null default capsule.clock(),
  sealed_day      date generated always as ((sealed_at at time zone 'UTC')::date) stored,
  reviewed_at     timestamptz,
  check ((status = 'withdrawn') = (body is null))
);
alter sequence capsule.letter_number owned by capsule.letters.number;

create index letters_counted  on capsule.letters (country) where status in ('pending','approved');
create index letters_queue    on capsule.letters (status, number);
create index letters_archive  on capsule.letters (sealed_day, slug) where status = 'approved';
create index letters_country  on capsule.letters (country, sealed_day, slug) where status = 'approved';
create index letters_category on capsule.letters (category, sealed_day, slug) where status = 'approved';

create or replace function capsule.refuse_late_letters() returns trigger language plpgsql as $$
begin
  if capsule.clock() >= capsule.closes_at() then
    raise exception 'The capsule is sealed' using errcode = 'CAP01';
  end if;
  return new;
end $$;
create trigger refuse_late_letters before insert on capsule.letters
  for each row execute function capsule.refuse_late_letters();

-- The only way the app reads letters for the public. Empty until opening day.
create view capsule.open_letters as
  select id, slug, body, key_id, country, category, sealed_day
  from capsule.letters
  where status = 'approved' and capsule.clock() >= capsule.opens_at();

-- Addresses are stored apart from letters with no reference between them, and
-- only the day is kept so the two cannot be matched up by time.
create table capsule.notify (
  id            uuid primary key default gen_random_uuid(),
  email         bytea not null,
  key_id        text not null,
  email_mac     text not null unique,
  token_hash    text not null unique,
  confirmed     boolean not null default false,
  created_on    date not null default (capsule.clock() at time zone 'UTC')::date,
  notified_at   timestamptz
);
create index notify_due on capsule.notify (id) where confirmed and notified_at is null;

create table capsule.reports (
  id           bigint generated always as identity primary key,
  letter_id    uuid not null references capsule.letters (id) on delete cascade,
  reason       text not null check (reason in ('personal','hate','threat','sexual','spam','other')),
  detail       text check (char_length(detail) <= 500),
  reporter_mac text not null,
  resolved     boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (letter_id, reporter_mac)
);
create index reports_open on capsule.reports (letter_id) where not resolved;

create table capsule.rate_limits (
  bucket     text primary key,
  hits       integer not null default 1,
  expires_at timestamptz not null
);
create index rate_limits_expiry on capsule.rate_limits (expires_at);

-- Who looked at what. Keepers can read sealed letters, so their actions are kept.
create table capsule.keeper_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  action    text not null,
  letter_id uuid,
  detail    text
);

alter table capsule.letters     enable row level security;
alter table capsule.notify      enable row level security;
alter table capsule.reports     enable row level security;
alter table capsule.rate_limits enable row level security;
alter table capsule.keeper_log  enable row level security;

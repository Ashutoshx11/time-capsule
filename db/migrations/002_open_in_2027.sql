-- The capsule opens the moment it closes: January 1, 2027, 00:00 UTC.
create or replace function capsule.opens_at() returns timestamptz
  language sql immutable as $$ select '2027-01-01 00:00:00+00'::timestamptz $$;

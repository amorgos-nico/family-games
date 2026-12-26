-- The shared family album: small square copies, only reachable through the album function.
create table album_photos (id uuid primary key, data bytea not null, at timestamptz not null default now());
alter table album_photos enable row level security;
do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then
  execute 'revoke all on album_photos from anon, authenticated';
end if; end $$;

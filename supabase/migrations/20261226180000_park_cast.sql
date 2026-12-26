-- The drivers of the car park game: a name and a small face for each role, only reachable through the album function.
create table park_cast (role text primary key, name text not null default '', face bytea, at timestamptz not null default now());
alter table park_cast enable row level security;
do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then
  execute 'revoke all on park_cast from anon, authenticated';
end if; end $$;

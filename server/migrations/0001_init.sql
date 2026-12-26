-- Row level security is on without policies: only the server function can read or write.
create table settings (key text primary key, value text not null);
create table puzzles (id uuid primary key default gen_random_uuid(), title text not null, entries jsonb not null, at timestamptz not null default now());
create table ai_calls (id bigint generated always as identity primary key, kind text not null, at timestamptz not null default now());
create table wrong_codes (id bigint generated always as identity primary key, at timestamptz not null default now());
alter table settings enable row level security;
alter table puzzles enable row level security;
alter table ai_calls enable row level security;
alter table wrong_codes enable row level security;
do $$ begin if exists (select 1 from pg_roles where rolname = 'anon') then
  execute 'revoke all on settings, puzzles, ai_calls, wrong_codes from anon, authenticated';
end if; end $$;

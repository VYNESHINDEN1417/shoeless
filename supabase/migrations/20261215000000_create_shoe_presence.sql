-- Persistent cross-device last-seen status for the two Shoeless access-code accounts.
create table if not exists public.shoe_presence (
  account_id text primary key check (account_id in ('042521', '222222')),
  last_seen timestamptz not null default now()
);

alter table public.shoe_presence enable row level security;

grant select, insert, update on public.shoe_presence to anon, authenticated;

drop policy if exists "Shoeless accounts can read presence" on public.shoe_presence;
create policy "Shoeless accounts can read presence"
  on public.shoe_presence for select
  to anon, authenticated
  using (true);

drop policy if exists "Shoeless accounts can write presence" on public.shoe_presence;
create policy "Shoeless accounts can write presence"
  on public.shoe_presence for insert
  to anon, authenticated
  with check (account_id in ('042521', '222222'));

drop policy if exists "Shoeless accounts can update presence" on public.shoe_presence;
create policy "Shoeless accounts can update presence"
  on public.shoe_presence for update
  to anon, authenticated
  using (true)
  with check (account_id in ('042521', '222222'));

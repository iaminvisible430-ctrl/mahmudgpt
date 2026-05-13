create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null default 'Default key',
  key_prefix text not null,
  key_hash text not null unique,
  scopes text[] not null default array['chat','image'],
  last_used_at timestamptz,
  request_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

create index if not exists api_keys_user_idx on public.api_keys(user_id);
create index if not exists api_keys_hash_idx on public.api_keys(key_hash);

alter table public.api_keys enable row level security;

create policy "Users view own keys" on public.api_keys
  for select using (auth.uid() = user_id);
create policy "Users create own keys" on public.api_keys
  for insert with check (auth.uid() = user_id);
create policy "Users revoke own keys" on public.api_keys
  for update using (auth.uid() = user_id);
create policy "Users delete own keys" on public.api_keys
  for delete using (auth.uid() = user_id);

create table if not exists public.api_key_usage (
  id bigserial primary key,
  key_id uuid not null references public.api_keys(id) on delete cascade,
  endpoint text not null,
  status integer not null,
  tokens integer,
  created_at timestamptz not null default now()
);

alter table public.api_key_usage enable row level security;
create policy "Users view own usage" on public.api_key_usage
  for select using (
    exists (select 1 from public.api_keys k where k.id = api_key_usage.key_id and k.user_id = auth.uid())
  );
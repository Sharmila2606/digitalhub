alter table public.provider_accounts
  add column if not exists api_token text,
  add column if not exists api_key text,
  add column if not exists api_secret text,
  add column if not exists last_synced_at timestamptz,
  add column if not exists sync_status text not null default 'manual';

comment on column public.provider_accounts.api_token is
  'AES-256-GCM encrypted with PROVIDER_CREDENTIALS_ENCRYPTION_KEY; never return to clients.';
comment on column public.provider_accounts.api_key is
  'AES-256-GCM encrypted with PROVIDER_CREDENTIALS_ENCRYPTION_KEY; never return to clients.';
comment on column public.provider_accounts.api_secret is
  'AES-256-GCM encrypted with PROVIDER_CREDENTIALS_ENCRYPTION_KEY; never return to clients.';

alter table public.provider_accounts
  drop constraint if exists provider_accounts_sync_status_check;
alter table public.provider_accounts
  add constraint provider_accounts_sync_status_check
  check (sync_status in ('manual', 'idle', 'syncing', 'synced', 'error'));

alter table public.provider_accounts enable row level security;
revoke all on table public.provider_accounts from anon;
grant select, insert, update, delete on table public.provider_accounts to authenticated;
drop policy if exists "Users manage their own provider_accounts" on public.provider_accounts;
create policy "Users manage their own provider_accounts"
  on public.provider_accounts
  for all
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

alter table public.domains
  alter column expiry_date drop not null,
  alter column auto_renew drop not null,
  add column if not exists provider_status text;

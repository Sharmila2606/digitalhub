alter table public.api_configurations
  add column if not exists api_key text,
  add column if not exists last_synced_at timestamptz,
  add column if not exists sync_status text not null default 'manual'
    check (sync_status in ('manual', 'idle', 'syncing', 'synced', 'error'));

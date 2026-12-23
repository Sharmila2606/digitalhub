alter table public.workspace_settings
  add column if not exists renewal_notifications boolean not null default true,
  add column if not exists status_notifications boolean not null default true;

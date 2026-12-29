alter table public.domains
  add column if not exists last_alert_sent_at timestamptz;

alter table public.hosting_services
  add column if not exists last_alert_sent_at timestamptz;

alter table public.subscriptions
  add column if not exists last_alert_sent_at timestamptz;

alter table public.workspace_settings
  add column if not exists email_alerts_enabled boolean not null default true;
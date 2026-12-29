alter table public.domains
  add column if not exists plan_name text,
  add column if not exists billing_cycle text not null default 'Monthly';

alter table public.hosting_services
  add column if not exists plan_name text;

alter table public.email_accounts
  add column if not exists plan_name text,
  add column if not exists billing_cycle text not null default 'Monthly',
  add column if not exists renewal_date date,
  add column if not exists cost numeric(12, 2) not null default 0 check (cost >= 0),
  add column if not exists currency text not null default 'USD',
  add column if not exists last_alert_sent_at timestamptz;

alter table public.subscriptions
  add column if not exists plan_name text;

update public.domains
set billing_cycle = 'Yearly';

update public.hosting_services
set cost = cost / 3,
    billing_cycle = 'Monthly'
where lower(billing_cycle) = 'quarterly';

update public.subscriptions
set amount = amount / 3,
    billing_cycle = 'Monthly'
where lower(billing_cycle) = 'quarterly';

update public.hosting_services
set billing_cycle = case lower(trim(billing_cycle))
  when 'weekly' then 'Weekly'
  when 'yearly' then 'Yearly'
  when 'annual' then 'Yearly'
  else 'Monthly'
end;

update public.subscriptions
set billing_cycle = case lower(trim(billing_cycle))
  when 'weekly' then 'Weekly'
  when 'yearly' then 'Yearly'
  when 'annual' then 'Yearly'
  else 'Monthly'
end;

update public.subscriptions
set plan_name = plan
where plan_name is null and plan is not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'domains_billing_cycle_check'
  ) then
    alter table public.domains
      add constraint domains_billing_cycle_check
      check (billing_cycle in ('Weekly', 'Monthly', 'Yearly'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'hosting_services_billing_cycle_check'
  ) then
    alter table public.hosting_services
      add constraint hosting_services_billing_cycle_check
      check (billing_cycle in ('Weekly', 'Monthly', 'Yearly'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'email_accounts_billing_cycle_check'
  ) then
    alter table public.email_accounts
      add constraint email_accounts_billing_cycle_check
      check (billing_cycle in ('Weekly', 'Monthly', 'Yearly'));
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'subscriptions_billing_cycle_check'
  ) then
    alter table public.subscriptions
      add constraint subscriptions_billing_cycle_check
      check (billing_cycle in ('Weekly', 'Monthly', 'Yearly'));
  end if;
end $$;

do $seed$
declare
  seed_owner_id constant uuid := 'b11e4257-8359-47a1-8575-3e68e2a05633';
begin
  if not exists (select 1 from auth.users where id = seed_owner_id) then
    raise exception 'Seed owner % does not exist in auth.users.', seed_owner_id;
  end if;

  insert into public.provider_accounts (
    owner_id, provider, name, email, category, notes, connection_type
  )
  select
    seed_owner_id,
    'DigitalHub Seed',
    'Seed: Provider Account',
    'seed@example.invalid',
    'Development',
    'Sample data from supabase/seed.sql',
    'Manual'
  where not exists (
    select 1 from public.provider_accounts
    where owner_id = seed_owner_id and name = 'Seed: Provider Account'
  );

  insert into public.domains (
    owner_id, name, registrar, registered_on, expiry_date, notes
  )
  select
    seed_owner_id,
    'seed.digitalhub.example',
    'Seed Registrar',
    current_date,
    current_date + 365,
    'Sample data from supabase/seed.sql'
  where not exists (
    select 1 from public.domains
    where owner_id = seed_owner_id and name = 'seed.digitalhub.example'
  )
  on conflict (owner_id, name) do nothing;

  insert into public.hosting_services (
    owner_id, name, provider, hosting_type, notes
  )
  select
    seed_owner_id,
    'Seed: Hosting Service',
    'DigitalHub Seed',
    'Shared',
    'Sample data from supabase/seed.sql'
  where not exists (
    select 1 from public.hosting_services
    where owner_id = seed_owner_id and name = 'Seed: Hosting Service'
  );

  insert into public.email_accounts (
    owner_id, address, provider, assigned_user, notes
  )
  select
    seed_owner_id,
    'seed@example.invalid',
    'DigitalHub Seed',
    'Seed User',
    'Sample data from supabase/seed.sql'
  where not exists (
    select 1 from public.email_accounts
    where owner_id = seed_owner_id and address = 'seed@example.invalid'
  )
  on conflict (owner_id, address) do nothing;

  insert into public.subscriptions (
    owner_id, name, provider, plan
  )
  select
    seed_owner_id,
    'Seed: Subscription',
    'DigitalHub Seed',
    'Sample Plan'
  where not exists (
    select 1 from public.subscriptions
    where owner_id = seed_owner_id and name = 'Seed: Subscription'
  );

  insert into public.api_configurations (
    owner_id, provider, project, identifier
  )
  select
    seed_owner_id,
    'DigitalHub Seed',
    'Seed Project',
    'seed-placeholder-not-a-credential'
  where not exists (
    select 1 from public.api_configurations
    where owner_id = seed_owner_id and project = 'Seed Project'
  );

  insert into public.workspace_settings (
    owner_id, workspace_name, default_currency, warning_threshold, date_format, dark_theme
  ) values (
    seed_owner_id, 'My Workspace', 'USD', 30, 'MMM d, yyyy', false
  )
  on conflict (owner_id) do nothing;
end
$seed$;

select 'provider_accounts' as table_name, count(*) as seed_rows
from public.provider_accounts
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633'
  and name = 'Seed: Provider Account'
union all
select 'domains', count(*)
from public.domains
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633'
  and name = 'seed.digitalhub.example'
union all
select 'hosting_services', count(*)
from public.hosting_services
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633'
  and name = 'Seed: Hosting Service'
union all
select 'email_accounts', count(*)
from public.email_accounts
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633'
  and address = 'seed@example.invalid'
union all
select 'subscriptions', count(*)
from public.subscriptions
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633'
  and name = 'Seed: Subscription'
union all
select 'api_configurations', count(*)
from public.api_configurations
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633'
  and project = 'Seed Project'
union all
select 'workspace_settings', count(*)
from public.workspace_settings
where owner_id = 'b11e4257-8359-47a1-8575-3e68e2a05633';

create table if not exists public.provider_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  name text not null,
  email text not null,
  category text,
  notes text,
  connection_type text not null default 'Manual',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  registrar text not null,
  account_id text,
  registered_on date not null,
  expiry_date date not null,
  auto_renew boolean not null default false,
  annual_cost numeric(12, 2) not null default 0 check (annual_cost >= 0),
  currency text not null default 'USD',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, name)
);

create table if not exists public.hosting_services (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  provider text not null,
  account_id text,
  hosting_type text not null,
  domain_id text,
  billing_cycle text not null default 'Monthly',
  cost numeric(12, 2) not null default 0 check (cost >= 0),
  currency text not null default 'USD',
  renewal_date date,
  status text not null default 'Active',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.email_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  address text not null,
  provider text not null,
  account_id text,
  domain_id text,
  assigned_user text not null,
  status text not null default 'Active',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, address)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  provider text not null,
  plan text not null,
  account_id text,
  billing_cycle text not null default 'Monthly',
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  currency text not null default 'USD',
  renewal_date date,
  billing_email text,
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.api_configurations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  project text not null,
  identifier text not null,
  usage text not null default '0%',
  cost numeric(12, 2) not null default 0 check (cost >= 0),
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  activity date,
  status text not null default 'Healthy',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_settings (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  workspace_name text not null default 'My Workspace',
  default_currency text not null default 'USD',
  warning_threshold integer not null default 30 check (warning_threshold between 1 and 365),
  date_format text not null default 'MMM d, yyyy',
  dark_theme boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists provider_accounts_owner_idx on public.provider_accounts(owner_id);
create index if not exists domains_owner_expiry_idx on public.domains(owner_id, expiry_date);
create index if not exists hosting_services_owner_idx on public.hosting_services(owner_id);
create index if not exists email_accounts_owner_idx on public.email_accounts(owner_id);
create index if not exists subscriptions_owner_renewal_idx on public.subscriptions(owner_id, renewal_date);
create index if not exists api_configurations_owner_idx on public.api_configurations(owner_id);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'provider_accounts',
    'domains',
    'hosting_services',
    'email_accounts',
    'subscriptions',
    'api_configurations',
    'workspace_settings'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on table public.%I from anon', table_name);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', table_name);
    execute format(
      'drop policy if exists %I on public.%I',
      'Users manage their own ' || table_name,
      table_name
    );
    execute format(
      'create policy %I on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
      'Users manage their own ' || table_name,
      table_name
    );
  end loop;
end $$;
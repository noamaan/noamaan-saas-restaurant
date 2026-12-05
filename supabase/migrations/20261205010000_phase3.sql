-- RasoiCloud Phase 3: day closing, khata, void audit, recipes, FSSAI/logo, realtime orders
alter table public.tenants add column if not exists fssai_no text default '';
alter table public.tenants add column if not exists address text default '';
alter table public.tenants add column if not exists logo_url text default '';
alter table public.tenants add column if not exists discount_limit_pct numeric default 20;
alter table public.tenants add column if not exists sheets_webhook_url text default '';
alter table public.orders add column if not exists discount_pct numeric default 0;
alter table public.orders add column if not exists void_reason text default '';
alter table public.orders add column if not exists voided_by text default '';
alter table public.orders add column if not exists voided_at timestamptz;
alter table public.orders add column if not exists created_by text default '';
alter table public.products add column if not exists hsn text default '';
alter table public.products add column if not exists recipe jsonb not null default '[]'::jsonb;
alter table public.customers add column if not exists credit_balance numeric default 0;
alter table public.customers add column if not exists gstin text default '';

create table if not exists public.day_closings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  date text not null, opening_cash numeric default 0, expected_cash numeric default 0,
  actual_cash numeric default 0, shortage numeric default 0,
  total_sales numeric default 0, cash_sales numeric default 0, upi_sales numeric default 0,
  card_sales numeric default 0, credit_sales numeric default 0, expenses numeric default 0,
  closing_by text default '', note text default '', created_at timestamptz default now()
);
create table if not exists public.khata_transactions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  customer_ref text default '', customer_name text default '', phone text default '',
  type text not null check (type in ('credit','payment')),
  amount numeric not null default 0, order_no text default '', note text default '',
  created_by text default '', created_at timestamptz default now()
);
alter table public.day_closings enable row level security;
alter table public.khata_transactions enable row level security;
drop policy if exists tenant_all_day_closings on public.day_closings;
create policy tenant_all_day_closings on public.day_closings for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));
drop policy if exists tenant_all_khata_transactions on public.khata_transactions;
create policy tenant_all_khata_transactions on public.khata_transactions for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id));

do $$ begin alter publication supabase_realtime add table public.orders; exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table public.day_closings; exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table public.khata_transactions; exception when others then null; end $$;

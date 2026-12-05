-- RasoiCloud initial multi-tenant schema
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null check (category in ('stall','cafe','restaurant')),
  tagline text default '',
  monthly_price int not null check (monthly_price>=0),
  yearly_price int not null check (yearly_price>=0),
  currency text not null default 'INR',
  features jsonb not null default '{}'::jsonb,
  limits jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz default now()
);
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  name text not null,
  slug text unique not null,
  category text not null check (category in ('stall','cafe','restaurant')),
  city text default '', phone text default '', gstin text default '', upi_id text default '',
  plan_id uuid references public.plans(id) on delete set null,
  status text not null default 'trial' check (status in ('trial','active','pending','suspended','expired')),
  subscription_start timestamptz, subscription_end timestamptz,
  created_at timestamptz default now()
);
create table if not exists public.profiles (
  id uuid primary key,
  email text unique not null,
  role text not null default 'tenant' check (role in ('super_admin','tenant')),
  tenant_id uuid references public.tenants(id) on delete set null,
  created_at timestamptz default now()
);
create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  plan_id uuid references public.plans(id) on delete set null,
  period text not null default 'monthly' check (period in ('monthly','yearly')),
  amount int not null, utr text unique not null, screenshot_url text default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid, reviewed_at timestamptz, admin_note text default '',
  created_at timestamptz default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  name text not null, category text default 'General', price numeric not null default 0,
  gst_rate numeric not null default 5, veg boolean default true, available boolean default true,
  description text default '', created_at timestamptz default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  client_id text not null, order_no text default '', order_type text default 'takeaway',
  table_label text default '', customer_name text default '', customer_phone text default '',
  items jsonb not null default '[]'::jsonb, subtotal numeric default 0, discount numeric default 0,
  gst_amount numeric default 0, total numeric default 0, payment_method text default 'cash',
  status text default 'open', kot_status text default 'new', created_at timestamptz default now(),
  unique (tenant_id, client_id)
);
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  name text default '', phone text not null, email text default '', loyalty_points int default 0,
  total_spent numeric default 0, visits int default 0, referral_code text default '', referred_by text default '',
  created_at timestamptz default now(), unique (tenant_id, phone)
);
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  name text not null, unit text default 'kg', qty numeric default 0, reorder_level numeric default 0,
  supplier_name text default '', created_at timestamptz default now()
);
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  name text not null, phone text default '', email text default '', created_at timestamptz default now()
);
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  title text not null, amount numeric default 0, category text default 'General', created_at timestamptz default now()
);
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(), tenant_id uuid references public.tenants(id) on delete cascade,
  code text not null, discount_pct numeric default 0, active boolean default true, created_at timestamptz default now(),
  unique (tenant_id, code)
);
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(), tenant_id uuid, actor text default '', action text not null,
  detail text default '', created_at timestamptz default now()
);
create table if not exists public.platform_settings (
  key text primary key, value text not null default '', updated_at timestamptz default now()
);
insert into public.platform_settings(key,value) values ('platform_upi_id','rasoicloud@upi'),('platform_name','RasoiCloud') on conflict (key) do nothing;
insert into public.plans(id,slug,name,category,tagline,monthly_price,yearly_price,features,limits,sort_order) values
('22222222-2222-2222-2222-222222222201','stall','Food Stall','stall','For street-food stalls & counters',99,999,'{"POS Billing":true,"GST Invoice":true,"Digital Menu":true,"Tables":false,"KOT":false,"Inventory":false,"WhatsApp CRM":false,"Online Ordering":true}'::jsonb,'{"products":50,"orders_per_month":1000,"users":1,"outlets":1}'::jsonb,1),
('22222222-2222-2222-2222-222222222202','cafe','Cafe','cafe','For cafes & bakeries',199,1599,'{"POS Billing":true,"GST Invoice":true,"Digital Menu":true,"Tables":true,"KOT":true,"Inventory":true,"WhatsApp CRM":true,"Online Ordering":true}'::jsonb,'{"products":200,"orders_per_month":5000,"users":3,"outlets":1}'::jsonb,2),
('22222222-2222-2222-2222-222222222203','restaurant','Restaurant','restaurant','For full-service restaurants',249,1999,'{"POS Billing":true,"GST Invoice":true,"Digital Menu":true,"Tables":true,"KOT":true,"Inventory":true,"WhatsApp CRM":true,"Online Ordering":true,"Multi-outlet":true}'::jsonb,'{"products":1000,"orders_per_month":20000,"users":10,"outlets":5}'::jsonb,3)
on conflict (slug) do nothing;
create or replace function public.is_super_admin() returns boolean language sql stable as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='super_admin') $$;
create or replace function public.is_tenant_member(tid uuid) returns boolean language sql stable as $$ select public.is_super_admin() or exists(select 1 from public.tenants where id=tid and owner_id=auth.uid()) $$;
alter table public.plans enable row level security;
alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.payment_submissions enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.customers enable row level security;
alter table public.inventory_items enable row level security;
alter table public.suppliers enable row level security;
alter table public.expenses enable row level security;
alter table public.coupons enable row level security;
alter table public.activity_logs enable row level security;
alter table public.platform_settings enable row level security;
drop policy if exists plans_read on public.plans; create policy plans_read on public.plans for select using (true);
drop policy if exists plans_admin on public.plans; create policy plans_admin on public.plans for all using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists tenants_all on public.tenants; create policy tenants_all on public.tenants for all using (public.is_super_admin() or owner_id=auth.uid()) with check (public.is_super_admin() or owner_id=auth.uid());
drop policy if exists profiles_own on public.profiles; create policy profiles_own on public.profiles for all using (id=auth.uid() or public.is_super_admin()) with check (id=auth.uid() or public.is_super_admin());
drop policy if exists settings_read on public.platform_settings; create policy settings_read on public.platform_settings for select using (true);
drop policy if exists settings_admin on public.platform_settings; create policy settings_admin on public.platform_settings for all using (public.is_super_admin()) with check (public.is_super_admin());
do $$ declare t text; begin foreach t in array array['payment_submissions','products','orders','customers','inventory_items','suppliers','expenses','coupons','activity_logs'] loop
  execute format('drop policy if exists tenant_all_%I on public.%I', t, t);
  execute format('create policy tenant_all_%I on public.%I for all using (public.is_tenant_member(tenant_id)) with check (public.is_tenant_member(tenant_id))', t, t);
end loop; end $$;
insert into storage.buckets(id,name,public) values ('payment-proofs','payment-proofs',true) on conflict (id) do nothing;
drop policy if exists proofs_read on storage.objects; create policy proofs_read on storage.objects for select using (bucket_id='payment-proofs');
drop policy if exists proofs_upload on storage.objects; create policy proofs_upload on storage.objects for insert with check (bucket_id='payment-proofs' and auth.role()='authenticated');

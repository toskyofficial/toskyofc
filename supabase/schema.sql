-- toskystore — Supabase PostgreSQL Schema & Row Level Security (RLS)
create extension if not exists "pgcrypto";

-- 1. Profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text,
  role text not null default 'member' check (role in ('member','reseller','partner','ceo','owner','admin')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "Users can read own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own display_name" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- 2. Store Settings (Branding URLs, Flash Sale, Panel Plans, Fee Admin)
create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.store_settings enable row level security;
create policy "Public read settings" on public.store_settings for select using (true);
create policy "Admin write settings" on public.store_settings for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 3. Categories (Dynamic custom categories)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  sort_order int not null default 0
);
alter table public.categories enable row level security;
create policy "Public read categories" on public.categories for select using (true);
create policy "Admin manage categories" on public.categories for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 4. Products & Variants
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  name text not null,
  description text not null default '',
  price int not null check (price >= 100),
  old_price int not null default 0,
  photo_url text not null default '',
  stocks text[] not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.products enable row level security;
create policy "Public read products" on public.products for select using (true);
create policy "Admin manage products" on public.products for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  price int not null check (price >= 100),
  stocks text[] not null default '{}'
);
alter table public.product_variants enable row level security;
create policy "Public read variants" on public.product_variants for select using (true);
create policy "Admin manage variants" on public.product_variants for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 5. Orders / Purchase History
create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  order_type text not null check (order_type in ('PRODUK','PANEL')),
  product_id text not null default '',
  title text not null,
  amount int not null check (amount >= 100),
  status text not null default 'PENDING' check (status in ('PENDING','PAID','CANCELLED')),
  detail text not null default '',
  delivery_data text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.orders enable row level security;
create policy "Users read own orders" on public.orders for select
  using (auth.uid() = user_id or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Users insert own orders" on public.orders for insert with check (auth.uid() = user_id);
create policy "Admin update orders" on public.orders for update
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 6. Reviews (Mandatory per PAID order, public read, verified buyer name)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null references public.orders(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  product_id text not null default '',
  buyer_name text not null,
  title text not null,
  stars int not null check (stars between 1 and 5),
  comment text not null check (char_length(comment) >= 3),
  created_at timestamptz not null default now()
);
alter table public.reviews enable row level security;
create policy "Public read reviews" on public.reviews for select using (true);
create policy "Buyers insert own review" on public.reviews for insert with check (auth.uid() = user_id);
create policy "Admin delete reviews" on public.reviews for delete
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

-- 7. Pterodactyl Panel Servers
create table if not exists public.panel_servers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  server_name text not null,
  username text not null,
  ram_label text not null,
  egg text not null,
  location text not null,
  status text not null default 'AKTIF',
  created_at timestamptz not null default now()
);
alter table public.panel_servers enable row level security;
create policy "Users read own servers" on public.panel_servers for select
  using (auth.uid() = user_id or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
create policy "Users insert own servers" on public.panel_servers for insert with check (auth.uid() = user_id);

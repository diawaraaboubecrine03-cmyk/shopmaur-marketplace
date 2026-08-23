-- ShopMaur V4 / Supabase
create extension if not exists pgcrypto;

create type public.user_role as enum ('customer','seller','admin');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  price numeric(12,2) not null check (price > 0),
  category text not null,
  emoji text default '🛍️',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete restrict,
  total numeric(12,2) not null check (total >= 0),
  payment_method text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "public products read" on public.products;
create policy "public products read" on public.products for select using (active = true);

drop policy if exists "seller insert own products" on public.products;
create policy "seller insert own products" on public.products for insert with check (
  seller_id = auth.uid() and exists (select 1 from public.profiles p where p.id=auth.uid() and p.role='seller')
);

drop policy if exists "seller update own products" on public.products;
create policy "seller update own products" on public.products for update using (seller_id=auth.uid()) with check (seller_id=auth.uid());

drop policy if exists "profile self read" on public.profiles;
create policy "profile self read" on public.profiles for select using (id=auth.uid());

drop policy if exists "orders self read" on public.orders;
create policy "orders self read" on public.orders for select using (customer_id=auth.uid());

drop policy if exists "orders self insert" on public.orders;
create policy "orders self insert" on public.orders for insert with check (customer_id=auth.uid());

drop policy if exists "order items self read" on public.order_items;
create policy "order items self read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id=order_id and o.customer_id=auth.uid())
);

-- Création automatique du profil après inscription Supabase Auth.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name','Utilisateur'),
          case when new.raw_user_meta_data->>'role'='seller' then 'seller'::user_role else 'customer'::user_role end);
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

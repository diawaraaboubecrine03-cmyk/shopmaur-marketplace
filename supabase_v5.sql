-- ShopMaur V5: execute after V4 schema.
-- Seller dashboard support and safer policies.
create index if not exists products_seller_id_idx on public.products(seller_id);
create index if not exists orders_customer_id_idx on public.orders(customer_id);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists order_items_product_id_idx on public.order_items(product_id);

drop policy if exists "seller read own products" on public.products;
create policy "seller read own products" on public.products for select to authenticated
using ((select auth.uid()) = seller_id or active = true);

drop policy if exists "seller update own products" on public.products;
create policy "seller update own products" on public.products for update to authenticated
using ((select auth.uid()) = seller_id)
with check ((select auth.uid()) = seller_id);

drop policy if exists "seller delete own products" on public.products;
create policy "seller delete own products" on public.products for delete to authenticated
using ((select auth.uid()) = seller_id);

drop policy if exists "seller read order items" on public.order_items;
create policy "seller read order items" on public.order_items for select to authenticated
using (
 exists (
   select 1 from public.orders o
   join public.products p on p.id = order_items.product_id
   where o.id = order_items.order_id
   and (o.customer_id = (select auth.uid()) or p.seller_id = (select auth.uid()))
 )
);

-- Profiles can be updated only by their owner. Role changes should be restricted in production;
-- for a stronger setup, move seller approval to an admin RPC.
drop policy if exists "profile self update" on public.profiles;
create policy "profile self update" on public.profiles for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

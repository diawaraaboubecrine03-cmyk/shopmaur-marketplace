-- Add payment fields to orders for Moosyl production tracking.
alter table public.orders add column if not exists payment_reference text;
alter table public.orders add column if not exists payment_checkout_url text;
create index if not exists orders_payment_reference_idx on public.orders(payment_reference);

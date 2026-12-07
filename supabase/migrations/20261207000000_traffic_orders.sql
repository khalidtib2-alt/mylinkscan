create table public.traffic_orders (
  id uuid primary key default gen_random_uuid(),
  package text not null check (package in ('starter', 'tier1', 'scale')),
  amount_usd integer not null,
  destination_url text not null,
  geo_preference text not null,
  contact_email text not null,
  payment_method text not null check (payment_method in ('creem', 'crypto_tron')),
  status text not null check (status in ('awaiting_payment', 'pending_review', 'paid', 'rejected')),
  creem_product_id text,
  creem_checkout_id text unique,
  tx_hash text unique,
  payment_note text,
  notified_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.traffic_orders enable row level security;
revoke all on public.traffic_orders from public, anon, authenticated;
grant select, insert, update on public.traffic_orders to service_role;

create table public.payment_transaction_claims (
  tx_hash text primary key
);
alter table public.payment_transaction_claims enable row level security;
revoke all on public.payment_transaction_claims from public, anon, authenticated;
grant insert on public.payment_transaction_claims to service_role;

insert into public.payment_transaction_claims (tx_hash)
select distinct lower(tx_hash) from public.pro_orders where tx_hash is not null;

create function public.claim_payment_transaction() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.tx_hash is not null then
    insert into public.payment_transaction_claims (tx_hash) values (lower(new.tx_hash));
  end if;
  return new;
end;
$$;
revoke all on function public.claim_payment_transaction() from public, anon, authenticated;
grant execute on function public.claim_payment_transaction() to service_role;

create trigger pro_order_transaction_claim before insert on public.pro_orders
for each row execute function public.claim_payment_transaction();

create trigger traffic_order_transaction_claim before insert on public.traffic_orders
for each row execute function public.claim_payment_transaction();

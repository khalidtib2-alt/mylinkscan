alter table public.pro_orders
  add column shield_plan text not null default 'pro' check (shield_plan in ('starter', 'pro', 'agency'));
alter table public.pro_subscriptions
  add column shield_plan text not null default 'pro' check (shield_plan in ('starter', 'pro', 'agency'));
grant delete on public.pro_webhook_events to service_role;

create table public.shield_monthly_usage (
  owner_hash text not null,
  month_start date not null,
  protected_clicks bigint not null check (protected_clicks >= 0),
  primary key (owner_hash, month_start)
);
alter table public.shield_monthly_usage enable row level security;
revoke all on public.shield_monthly_usage from public, anon, authenticated;
grant select, insert, update on public.shield_monthly_usage to service_role;

create function public.count_shield_monthly_usage() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  hits bigint := coalesce(new.human_clicks, 0)::bigint - coalesce(old.human_clicks, 0)
               + coalesce(new.blocked_bots, 0)::bigint - coalesce(old.blocked_bots, 0);
begin
  if new.creator_hash is not null and hits > 0 then
    insert into public.shield_monthly_usage (owner_hash, month_start, protected_clicks)
    values (new.creator_hash, pg_catalog.date_trunc('month', pg_catalog.now() at time zone 'UTC')::date, hits)
    on conflict (owner_hash, month_start) do update set
      protected_clicks = public.shield_monthly_usage.protected_clicks + excluded.protected_clicks;
  end if;
  return new;
end;
$$;
revoke all on function public.count_shield_monthly_usage() from public, anon, authenticated;

create trigger count_shield_monthly_usage
after update of human_clicks, blocked_bots on public.shield_links
for each row execute function public.count_shield_monthly_usage();

create function public.create_shield_link_for_tier(
  p_slug text, p_destination text, p_token text, p_creator text, p_plan text
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  link_limit integer := case p_plan when 'starter' then 15 when 'pro' then null when 'agency' then null else 2 end;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_creator, 0));
  if link_limit is not null and (select count(*) from public.shield_links where creator_hash = p_creator) >= link_limit then
    return 'limit';
  end if;
  insert into public.shield_links (slug, destination_url, manage_token, creator_hash)
  values (p_slug, p_destination, p_token, p_creator)
  on conflict (slug) do nothing;
  if not found then return 'conflict'; end if;
  return 'created';
end;
$$;
revoke all on function public.create_shield_link_for_tier(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_shield_link_for_tier(text, text, text, text, text) to service_role;

create function public.claim_shield_links(p_links jsonb, p_creator text, p_plan text)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  slots integer;
  claimed integer;
begin
  if p_plan not in ('starter', 'pro', 'agency') then return 0; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_creator, 0));
  if p_plan = 'starter' then
    select greatest(0, 15 - count(*)) into slots from public.shield_links where creator_hash = p_creator;
  end if;

  with candidates as (
    select link.id
    from public.shield_links link
    where link.creator_hash is distinct from p_creator
      and exists (
        select 1 from pg_catalog.jsonb_array_elements(p_links) item
        where link.slug = item ->> 'slug' and link.manage_token = item ->> 'token'
      )
    order by link.id
    limit slots
    for update of link
  )
  update public.shield_links link
  set creator_hash = p_creator
  from candidates
  where link.id = candidates.id;
  get diagnostics claimed = row_count;
  return claimed;
end;
$$;
revoke all on function public.claim_shield_links(jsonb, text, text) from public, anon, authenticated;
grant execute on function public.claim_shield_links(jsonb, text, text) to service_role;

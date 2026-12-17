create table public.control_test_hits (
  impressionid text primary key check (length(impressionid) between 1 and 512),
  batch text not null,
  zone_id text,
  user_agent text,
  loaded_at timestamptz not null default now()
);

alter table public.control_test_hits enable row level security;
revoke all on public.control_test_hits from anon, authenticated;
grant select, insert on public.control_test_hits to service_role;

create function public.control_test_summary() returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with zones as (
    select batch, zone_id, count(*) as hits,
           row_number() over (partition by batch order by zone_id is null, count(*) desc, zone_id) as position
    from public.control_test_hits
    group by batch, zone_id
  ), batches as (
    select batch, sum(hits) as unique_hits,
           coalesce(jsonb_agg(jsonb_build_object('zone_id', zone_id, 'hits', hits) order by position)
             filter (where zone_id is not null and position <= 10), '[]'::jsonb) as top_zones
    from zones group by batch
  )
  select coalesce(jsonb_agg(to_jsonb(b) order by b.batch), '[]'::jsonb) from batches b;
$$;

revoke execute on function public.control_test_summary() from public, anon, authenticated;
grant execute on function public.control_test_summary() to service_role;

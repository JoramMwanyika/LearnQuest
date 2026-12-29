-- Harden public.kito_daily_usage so learners CANNOT reset or alter their own usage count.
-- Never edits the previously applied migration (20261229151500_create_learnquest_tables.sql).

revoke insert, update, delete on public.kito_daily_usage from authenticated;
drop policy if exists "kito_daily_usage_insert_own" on public.kito_daily_usage;
drop policy if exists "kito_daily_usage_update_own" on public.kito_daily_usage;

-- Atomic server-verified quota consumer: checks auth.uid(), increments by 1 ONLY if
-- today's count is below p_daily_limit, and returns true (allowed) or false (limit hit).
create or replace function public.consume_kito_quota(p_daily_limit integer default 60)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := auth.uid();
  v_limit integer := greatest(1, least(coalesce(p_daily_limit, 60), 500));
  v_count integer;
begin
  if v_uid is null or v_uid = '' then
    return false;
  end if;

  insert into public.kito_daily_usage (owner_id, usage_date, call_count, updated_at)
  values (v_uid, current_date, 1, now())
  on conflict (owner_id, usage_date) do update
    set call_count = public.kito_daily_usage.call_count + 1,
        updated_at = now()
    where public.kito_daily_usage.call_count < v_limit
  returning call_count into v_count;

  return v_count is not null;
end;
$$;

revoke all on function public.consume_kito_quota(integer) from public, anon;
grant execute on function public.consume_kito_quota(integer) to authenticated;

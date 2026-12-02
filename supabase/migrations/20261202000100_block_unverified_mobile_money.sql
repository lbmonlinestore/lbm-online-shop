-- Prevent unsupported MTN/Airtel payment submissions and false manual verification.
-- A provider adapter must be implemented before these methods can be re-enabled.

create or replace function public.lbm_reject_unverified_mobile_money()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_method text := lower(pg_catalog.btrim(coalesce(to_jsonb(new)->>'payment_method','')));
  v_new_status text;
  v_old_status text;
begin
  if tg_table_name = 'orders' then
    if v_method in ('mtn mobile money','airtel money') then
      if tg_op = 'INSERT' then
        raise exception 'MTN/Airtel checkout is temporarily unavailable until secure provider verification is connected. Choose another payment method.';
      end if;
      v_new_status := lower(pg_catalog.btrim(coalesce(to_jsonb(new)->>'payment_status','')));
      v_old_status := lower(pg_catalog.btrim(coalesce(to_jsonb(old)->>'payment_status','')));
      if v_new_status in ('paid','verified','complete','completed','approved')
         and v_new_status is distinct from v_old_status then
        raise exception 'MTN/Airtel payments cannot be marked verified until secure provider verification is connected.';
      end if;
    end if;
    return new;
  end if;

  if tg_table_name = 'lay_bay_deposits' then
    if v_method in ('mtn mobile money','airtel money') then
      if tg_op = 'INSERT' then
        raise exception 'MTN/Airtel Lay-Bay deposits are temporarily unavailable until secure provider verification is connected. Choose another payment method.';
      end if;
      v_new_status := lower(pg_catalog.btrim(coalesce(to_jsonb(new)->>'verification_status','')));
      v_old_status := lower(pg_catalog.btrim(coalesce(to_jsonb(old)->>'verification_status','')));
      if v_new_status in ('approved','verified','paid','complete','completed')
         and v_new_status is distinct from v_old_status then
        raise exception 'An MTN/Airtel Lay-Bay deposit cannot be approved until secure provider verification is connected.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists lbm_block_unverified_mobile_money_orders on public.orders;
create trigger lbm_block_unverified_mobile_money_orders
before insert or update of payment_status on public.orders
for each row execute function public.lbm_reject_unverified_mobile_money();

drop trigger if exists lbm_block_unverified_mobile_money_lay_bay_deposits on public.lay_bay_deposits;
create trigger lbm_block_unverified_mobile_money_lay_bay_deposits
before insert or update of verification_status on public.lay_bay_deposits
for each row execute function public.lbm_reject_unverified_mobile_money();

update public.site_settings
set setting_value = jsonb_set(
  jsonb_set(setting_value::jsonb, '{mtn,enabled}', 'false'::jsonb, true),
  '{airtel,enabled}', 'false'::jsonb, true
)::text
where setting_key = 'payment_methods';

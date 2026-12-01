-- Payment-first checkout for LBM Online Shop.
-- Orders are persisted before payment; only a verified/approved payment can unlock WhatsApp completion.

begin;

alter table public.orders
  add column if not exists checkout_recovery_hash bytea,
  add column if not exists checkout_started_at timestamptz,
  add column if not exists checkout_completed_at timestamptz;

create or replace function public.create_lbm_checkout_order_secure(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_items jsonb,
  p_total numeric,
  p_payment_method text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_method text := pg_catalog.btrim(coalesce(p_payment_method, ''));
  v_item jsonb;
  v_product public.products%rowtype;
  v_product_id bigint;
  v_quantity integer;
  v_price numeric;
  v_subtotal numeric;
  v_calculated_total numeric := 0;
  v_order_id bigint;
  v_recovery_code text;
  v_reserved integer;
  v_line record;
  v_payment_status text;
begin
  if nullif(pg_catalog.btrim(coalesce(p_customer_name,'')), '') is null
     or pg_catalog.length(pg_catalog.btrim(p_customer_name)) > 120
     or nullif(pg_catalog.btrim(coalesce(p_phone,'')), '') is null
     or pg_catalog.length(pg_catalog.btrim(p_phone)) > 30 then
    raise exception 'Enter a valid customer name and phone number.';
  end if;
  if pg_catalog.length(coalesce(p_address,'')) > 500 then
    raise exception 'Delivery address is too long.';
  end if;
  if v_method not in ('Cash on Delivery','MTN Mobile Money','Airtel Money') then
    raise exception 'This payment method is not currently available.';
  end if;
  if pg_catalog.jsonb_typeof(p_items) is distinct from 'array'
     or pg_catalog.jsonb_array_length(p_items) < 1
     or pg_catalog.jsonb_array_length(p_items) > 30 then
    raise exception 'Your order must contain between 1 and 30 product lines.';
  end if;

  for v_item in select value from pg_catalog.jsonb_array_elements(p_items) loop
    begin
      v_product_id := nullif(v_item->>'product_id','')::bigint;
      v_quantity := nullif(v_item->>'quantity','')::integer;
      v_price := nullif(v_item->>'price','')::numeric;
    exception when others then
      raise exception 'An order line contains invalid product, quantity or price details.';
    end;
    if v_product_id is null or v_quantity is null or v_quantity < 1
       or v_price is null or v_price <= 0 then
      raise exception 'An order line contains invalid product, quantity or price details.';
    end if;
    select * into v_product from public.products where id = v_product_id;
    if not found then raise exception 'A product in your basket is no longer available.'; end if;
    if v_price <> v_product.price then
      raise exception 'The price of % has changed. Refresh your basket before continuing.', v_product.name;
    end if;
    if v_quantity > coalesce(v_product.stock,0) then
      raise exception 'There is not enough stock for %.', v_product.name;
    end if;
    if nullif(pg_catalog.btrim(coalesce(v_item->>'selected_size','')), '') is not null
       and pg_catalog.jsonb_typeof(v_product.available_sizes) = 'array'
       and not (v_product.available_sizes ? pg_catalog.btrim(v_item->>'selected_size')) then
      raise exception 'The selected size for % is no longer available.', v_product.name;
    end if;
    if nullif(pg_catalog.btrim(coalesce(v_item->>'selected_colour','')), '') is not null
       and pg_catalog.jsonb_typeof(v_product.available_colours) = 'array'
       and not (v_product.available_colours ? pg_catalog.btrim(v_item->>'selected_colour')) then
      raise exception 'The selected colour for % is no longer available.', v_product.name;
    end if;
    v_subtotal := v_price * v_quantity;
    v_calculated_total := v_calculated_total + v_subtotal;
  end loop;

  if p_total is null or pg_catalog.round(p_total,2) <> pg_catalog.round(v_calculated_total,2) then
    raise exception 'The order total has changed. Refresh your basket and try again.';
  end if;

  -- Lock products and reserve stock before inserting the order.
  for v_line in
    select (x.value->>'product_id')::bigint as product_id,
           sum((x.value->>'quantity')::integer)::integer as quantity
    from pg_catalog.jsonb_array_elements(p_items) x(value)
    group by (x.value->>'product_id')::bigint
    order by (x.value->>'product_id')::bigint
  loop
    select p.stock into v_reserved
    from public.products p
    where p.id = v_line.product_id
    for update;
    if not found then raise exception 'A product in your basket is no longer available.'; end if;
    select coalesce(sum(r.quantity),0)::integer into v_reserved
    from public.lbm_inventory_reservations r
    where r.product_id = v_line.product_id
      and r.status = 'active'
      and r.expires_at > pg_catalog.now();
    if v_reserved + v_line.quantity > (select p.stock from public.products p where p.id=v_line.product_id) then
      raise exception 'Stock has just changed for one of your products. Please update your basket.';
    end if;
  end loop;

  v_recovery_code := pg_catalog.encode(extensions.gen_random_bytes(32), 'hex');
  v_payment_status := case
    when v_method = 'Cash on Delivery' then 'Awaiting Cash Confirmation'
    else 'Awaiting Provider Integration'
  end;

  insert into public.orders (
    customer_name, phone, address, items, total, status,
    payment_method, payment_status, checkout_recovery_hash,
    checkout_started_at, payment_deadline_at
  ) values (
    pg_catalog.btrim(p_customer_name), pg_catalog.btrim(p_phone),
    nullif(pg_catalog.btrim(coalesce(p_address,'')), ''),
    p_items, v_calculated_total, 'Pending', v_method, v_payment_status,
    extensions.digest(pg_catalog.convert_to(v_recovery_code,'UTF8'),'sha256'),
    pg_catalog.now(), pg_catalog.now() + interval '24 hours'
  ) returning id into v_order_id;

  update public.orders
  set payment_reference = 'LBM-' || pg_catalog.lpad(v_order_id::text,7,'0')
  where id = v_order_id;

  for v_line in
    select (x.value->>'product_id')::bigint as product_id,
           sum((x.value->>'quantity')::integer)::integer as quantity
    from pg_catalog.jsonb_array_elements(p_items) x(value)
    group by (x.value->>'product_id')::bigint
    order by (x.value->>'product_id')::bigint
  loop
    insert into public.lbm_inventory_reservations(
      order_id, product_id, quantity, status, expires_at
    ) values (
      v_order_id, v_line.product_id, v_line.quantity, 'active',
      pg_catalog.now() + interval '24 hours'
    );
  end loop;

  return pg_catalog.jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'payment_reference', 'LBM-' || pg_catalog.lpad(v_order_id::text,7,'0'),
    'recovery_code', v_recovery_code,
    'total', v_calculated_total,
    'payment_method', v_method,
    'payment_status', v_payment_status,
    'payment_deadline_at', pg_catalog.now() + interval '24 hours'
  );
end;
$$;

create or replace function public.get_lbm_checkout_order_secure(
  p_order_id bigint,
  p_recovery_code text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_order public.orders%rowtype; v_hash bytea;
begin
  if p_order_id is null or pg_catalog.length(pg_catalog.btrim(coalesce(p_recovery_code,''))) <> 64
     or pg_catalog.btrim(p_recovery_code) !~ '^[0-9a-fA-F]{64}$' then
    raise exception 'Enter a valid order number and recovery code.';
  end if;
  v_hash := extensions.digest(pg_catalog.convert_to(pg_catalog.lower(pg_catalog.btrim(p_recovery_code)),'UTF8'),'sha256');
  select * into v_order from public.orders where id=p_order_id for update;
  if not found or v_order.checkout_recovery_hash is null or v_order.checkout_recovery_hash <> v_hash then
    raise exception 'Order number or recovery code is incorrect.';
  end if;
  return pg_catalog.jsonb_build_object(
    'success',true,'order_id',v_order.id,'payment_reference',v_order.payment_reference,
    'payment_method',v_order.payment_method,'payment_status',v_order.payment_status,
    'order_status',v_order.status,'total',v_order.total,
    'payment_deadline_at',v_order.payment_deadline_at,
    'checkout_completed_at',v_order.checkout_completed_at
  );
end;
$$;

create or replace function public.complete_lbm_checkout_secure(
  p_order_id bigint,
  p_recovery_code text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_order public.orders%rowtype; v_hash bytea;
begin
  if p_order_id is null or pg_catalog.length(pg_catalog.btrim(coalesce(p_recovery_code,''))) <> 64
     or pg_catalog.btrim(p_recovery_code) !~ '^[0-9a-fA-F]{64}$' then
    raise exception 'Enter a valid order number and recovery code.';
  end if;
  v_hash := extensions.digest(pg_catalog.convert_to(pg_catalog.lower(pg_catalog.btrim(p_recovery_code)),'UTF8'),'sha256');
  select * into v_order from public.orders where id=p_order_id for update;
  if not found or v_order.checkout_recovery_hash is null or v_order.checkout_recovery_hash <> v_hash then
    raise exception 'Order number or recovery code is incorrect.';
  end if;
  if coalesce(v_order.payment_status,'') <> 'Paid' then
    raise exception 'Payment has not been verified or approved. Checkout remains locked.';
  end if;
  if lower(coalesce(v_order.status,'')) = 'cancelled' then
    raise exception 'This order has been cancelled.';
  end if;
  update public.orders set checkout_completed_at=coalesce(checkout_completed_at,pg_catalog.now()),
    status=case when status='Pending' then 'Confirmed' else status end,
    updated_at=pg_catalog.now()
  where id=p_order_id returning * into v_order;
  return pg_catalog.jsonb_build_object(
    'success',true,'order_id',v_order.id,'payment_reference',v_order.payment_reference,
    'customer_name',v_order.customer_name,'phone',v_order.phone,'address',v_order.address,
    'items',v_order.items,'total',v_order.total,'payment_method',v_order.payment_method,
    'payment_status',v_order.payment_status,'checkout_completed_at',v_order.checkout_completed_at
  );
end;
$$;

create or replace function public.confirm_lbm_cash_payment(p_order_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_order public.orders%rowtype;
begin
  if auth.uid() is null or not exists (
    select 1 from public.admin_users a where a.user_id=auth.uid()
  ) then raise exception 'Only an authorised LBM administrator can confirm cash received.'; end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if v_order.payment_method <> 'Cash on Delivery' then
    raise exception 'Manual confirmation is permitted only for cash orders.';
  end if;
  if v_order.payment_status='Paid' then
    return pg_catalog.jsonb_build_object('success',true,'order_id',p_order_id,'payment_status','Paid');
  end if;
  if v_order.payment_status <> 'Awaiting Cash Confirmation' then
    raise exception 'This order is not awaiting cash confirmation.';
  end if;
  if v_order.payment_deadline_at is not null and v_order.payment_deadline_at <= pg_catalog.now() then
    raise exception 'The payment window has expired. Ask the customer to place a new order.';
  end if;
  perform public.lbm_consume_order_inventory(p_order_id);
  update public.orders set payment_status='Paid',payment_verified_at=pg_catalog.now(),
    payment_verified_by=auth.uid(),status='Confirmed',updated_at=pg_catalog.now()
  where id=p_order_id;
  return pg_catalog.jsonb_build_object('success',true,'order_id',p_order_id,'payment_status','Paid');
end;
$$;

create or replace function public.expire_lbm_pending_checkout_orders()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare v_order record; v_count integer := 0;
begin
  for v_order in
    select id from public.orders
    where status='Pending'
      and payment_status in ('Awaiting Cash Confirmation','Awaiting Provider Integration')
      and payment_deadline_at is not null and payment_deadline_at <= pg_catalog.now()
    for update
  loop
    update public.lbm_inventory_reservations
      set status='released',released_at=pg_catalog.now()
    where order_id=v_order.id and status='active';
    update public.orders set status='Cancelled',payment_status='Expired',updated_at=pg_catalog.now()
    where id=v_order.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke all on function public.create_lbm_checkout_order_secure(text,text,text,jsonb,numeric,text) from public;
revoke all on function public.get_lbm_checkout_order_secure(bigint,text) from public;
revoke all on function public.complete_lbm_checkout_secure(bigint,text) from public;
revoke all on function public.confirm_lbm_cash_payment(bigint) from public;
revoke all on function public.expire_lbm_pending_checkout_orders() from public;

grant execute on function public.create_lbm_checkout_order_secure(text,text,text,jsonb,numeric,text) to anon, authenticated;
grant execute on function public.get_lbm_checkout_order_secure(bigint,text) to anon, authenticated;
grant execute on function public.complete_lbm_checkout_secure(bigint,text) to anon, authenticated;
grant execute on function public.confirm_lbm_cash_payment(bigint) to authenticated;

do $$
declare v_job_id bigint;
begin
  select jobid into v_job_id from cron.job where jobname='lbm-pending-checkout-expiry-every-five-minutes' limit 1;
  if v_job_id is not null then perform cron.unschedule(v_job_id); end if;
  perform cron.schedule(
    'lbm-pending-checkout-expiry-every-five-minutes',
    '*/5 * * * *',
    'select public.expire_lbm_pending_checkout_orders();'
  );
end;
$$;

commit;

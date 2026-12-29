-- UPDATE FOR THE NEW DESIGN (December 2026)
-- Run this once in Supabase: SQL Editor > New query > paste this whole file > Run.
-- It is safe to run again. It changes no orders and deletes nothing.
--
-- 1. Hides five bags whose photos show a famous designer's emblem.
-- 2. Lets the tracking page show product photos, the payment method and the delivery state.
-- 3. Speeds up the owner dashboard's order lists.

-- 1. Designer-emblem bags: hidden from the shop (still in old orders).
update public.products
   set active = false
 where id in ('bag4', 'bag22', 'bag29', 'bag35', 'bag40');

-- 2. Tracking: same rules as before (order number AND phone must match), a little more detail.
create or replace function public.track_order(p_order_number text, p_phone text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  o public.orders;
begin
  select * into o from public.orders
   where order_number = upper(trim(p_order_number))
     and right(regexp_replace(phone, '\D', '', 'g'), 10) = right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10)
     and length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 10;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'payment_status', o.payment_status,
    'payment_method', o.payment_method,
    'state', o.state,
    'subtotal', o.subtotal,
    'delivery_fee', o.delivery_fee,
    'total', o.total,
    'rider_name', o.rider_name,
    'rider_phone', o.rider_phone,
    'tracking_link', o.tracking_link,
    'tracking_note', o.tracking_note,
    'created_at', o.created_at,
    'updated_at', o.updated_at,
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
                  'name', i.name, 'quantity', i.quantity, 'unit_price', i.unit_price,
                  'image_url', (select p.image_url from public.products p where p.id = i.product_id))), '[]'::jsonb)
                from public.order_items i where i.order_id = o.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('status', e.status, 'note', e.note, 'at', e.created_at) order by e.created_at), '[]'::jsonb)
                 from public.order_events e where e.order_id = o.id)
  );
end;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- 3. Faster order lists in the dashboard.
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);

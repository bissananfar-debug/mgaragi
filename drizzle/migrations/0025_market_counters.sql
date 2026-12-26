-- Home page counters. Real figures only, totals only (no names, no orders). Safe to run more than once.
-- Run in the Supabase SQL editor after the earlier migrations.
CREATE OR REPLACE FUNCTION public.market_counters()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'parts', (SELECT count(*) FROM public.products WHERE active),
    -- A store counts when it has parts online or belongs to a registered seller.
    'stores', (SELECT count(*) FROM public.vendors v WHERE NOT v.managed_by_admin
                 OR EXISTS (SELECT 1 FROM public.products p WHERE p.vendor_id = v.id AND p.active)),
    -- Sellers with their own account (stores created by the admin are not sellers yet).
    'sellers', (SELECT count(*) FROM public.vendors WHERE NOT managed_by_admin AND owner_id <> '00000000-0000-0000-0000-000000000001'::uuid),
    -- Orders with at least one delivered part.
    'sales', (SELECT count(DISTINCT order_id) FROM public.order_items WHERE vendor_status = 'delivered')
  )
$$;
REVOKE EXECUTE ON FUNCTION public.market_counters() FROM public;
GRANT EXECUTE ON FUNCTION public.market_counters() TO anon, authenticated;

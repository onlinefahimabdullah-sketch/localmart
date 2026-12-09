-- Lock down public execution on privileged functions.
-- Keep checkout available to guest and authenticated customers.
REVOKE EXECUTE ON FUNCTION public.get_admin_dashboard_stats()
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats()
TO authenticated;

-- RLS policies and admin checks call this helper for signed-in users.
REVOKE EXECUTE ON FUNCTION public.is_store_admin()
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_store_admin()
TO authenticated;

-- Auth trigger functions are invoked by PostgreSQL triggers, not clients.
REVOKE EXECUTE ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

-- Explicitly preserve guest checkout and signed-in checkout.
GRANT EXECUTE ON FUNCTION public.create_customer_order(
  text, text, text, text, text, jsonb
) TO anon, authenticated;

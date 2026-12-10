-- Lock down public execution on privileged functions.
-- Customer checkout requires an authenticated account so orders are linked to order history.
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

-- Only signed-in customers can create orders through the application.
REVOKE EXECUTE ON FUNCTION public.create_customer_order(
  text, text, text, text, text, jsonb
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_customer_order(
  text, text, text, text, text, jsonb
) TO authenticated;

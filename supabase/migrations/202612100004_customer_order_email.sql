-- Store optional customer email on authenticated orders without granting direct UPDATE access.
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_email text;

CREATE OR REPLACE FUNCTION public.set_customer_order_email(
  p_order_id bigint,
  p_email text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_email text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_email := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_email, '')));
  IF v_email = '' OR pg_catalog.length(v_email) > 254
     OR v_email !~ '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' THEN
    RAISE EXCEPTION 'A valid email address is required';
  END IF;

  UPDATE public.orders
     SET customer_email = v_email
   WHERE id = p_order_id
     AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or access denied';
  END IF;

  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.set_customer_order_email(bigint, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_customer_order_email(bigint, text)
  TO authenticated;

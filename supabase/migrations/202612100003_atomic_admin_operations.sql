-- Atomic admin operations: inventory adjustments and payment/order status sync.
-- Apply this migration in Supabase SQL Editor before using the updated admin screens.

CREATE OR REPLACE FUNCTION public.admin_adjust_product_stock(
  p_product_id bigint,
  p_change_type text,
  p_quantity integer,
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_previous_stock integer;
  v_new_stock integer;
BEGIN
  IF NOT public.is_store_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_change_type IS NULL OR p_change_type NOT IN ('increase', 'decrease', 'adjustment') THEN
    RAISE EXCEPTION 'Invalid inventory change type';
  END IF;

  IF p_quantity IS NULL OR p_quantity < 0 OR (p_change_type <> 'adjustment' AND p_quantity = 0) THEN
    RAISE EXCEPTION 'Quantity must be positive; exact stock adjustment may be zero';
  END IF;

  SELECT stock_quantity
    INTO v_previous_stock
    FROM public.products
   WHERE id = p_product_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  IF p_change_type = 'increase' THEN
    v_new_stock := v_previous_stock + p_quantity;
  ELSIF p_change_type = 'decrease' THEN
    v_new_stock := v_previous_stock - p_quantity;
  ELSE
    v_new_stock := p_quantity;
  END IF;

  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock cannot be negative';
  END IF;

  UPDATE public.products
     SET stock_quantity = v_new_stock,
         updated_at = pg_catalog.now()
   WHERE id = p_product_id;

  INSERT INTO public.inventory_history (
    product_id, change_type, quantity, previous_stock,
    new_stock, note, created_by
  )
  VALUES (
    p_product_id, p_change_type,
    CASE WHEN p_change_type = 'adjustment' THEN GREATEST(ABS(v_new_stock - v_previous_stock), 1) ELSE p_quantity END,
    v_previous_stock, v_new_stock, NULLIF(pg_catalog.btrim(COALESCE(p_note, '')), ''),
    auth.uid()
  );

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'product_id', p_product_id,
    'previous_stock', v_previous_stock,
    'new_stock', v_new_stock
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_adjust_product_stock(bigint, text, integer, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_product_stock(bigint, text, integer, text)
  TO authenticated;


CREATE OR REPLACE FUNCTION public.admin_update_payment_status(
  p_payment_id bigint,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_order_id bigint;
BEGIN
  IF NOT public.is_store_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  IF p_status IS NULL OR p_status NOT IN ('pending', 'paid', 'failed', 'refunded') THEN
    RAISE EXCEPTION 'Invalid payment status';
  END IF;

  SELECT order_id
    INTO v_order_id
    FROM public.payments
   WHERE id = p_payment_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  UPDATE public.payments
     SET status = p_status
   WHERE id = p_payment_id;

  UPDATE public.orders
     SET payment_status = p_status
   WHERE id = v_order_id;

  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'payment_id', p_payment_id,
    'order_id', v_order_id,
    'status', p_status
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_update_payment_status(bigint, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_payment_status(bigint, text)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.create_order_from_cart(
  p_customer_name text,
  p_phone text,
  p_area text,
  p_block text,
  p_street text,
  p_house text,
  p_notes text DEFAULT NULL,
  p_payment_method text DEFAULT 'cod'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_subtotal integer;
  v_delivery integer;
  v_item_count integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_payment_method NOT IN ('cod', 'knet') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;
  IF length(trim(p_customer_name)) < 2 OR length(trim(p_customer_name)) > 120 THEN
    RAISE EXCEPTION 'Invalid customer name';
  END IF;
  IF length(trim(p_phone)) < 8 OR length(trim(p_phone)) > 24 THEN
    RAISE EXCEPTION 'Invalid phone number';
  END IF;
  IF length(trim(p_area)) < 2 OR length(trim(p_block)) < 1 OR length(trim(p_street)) < 1 OR length(trim(p_house)) < 1 THEN
    RAISE EXCEPTION 'Incomplete delivery address';
  END IF;

  SELECT sum(ci.quantity * p.price_fils)::integer, sum(ci.quantity)::integer
    INTO v_subtotal, v_item_count
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.user_id = v_user_id;

  IF v_item_count IS NULL OR v_item_count = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  v_delivery := CASE WHEN v_subtotal >= 20000 THEN 0 ELSE 1000 END;

  INSERT INTO public.orders (
    user_id, customer_name, phone, area, block, street, house, notes,
    payment_method, payment_status, subtotal_fils, delivery_fils, total_fils
  ) VALUES (
    v_user_id, trim(p_customer_name), trim(p_phone), trim(p_area), trim(p_block),
    trim(p_street), trim(p_house), nullif(trim(coalesce(p_notes, '')), ''),
    p_payment_method, 'pending', v_subtotal, v_delivery, v_subtotal + v_delivery
  ) RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (order_id, product_id, name_ar, name_en, unit_price_fils, quantity)
  SELECT v_order_id, p.id, p.name_ar, p.name_en, p.price_fils, ci.quantity
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.user_id = v_user_id;

  DELETE FROM public.cart_items WHERE user_id = v_user_id;
  RETURN v_order_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_order_from_cart(text, text, text, text, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_order_from_cart(text, text, text, text, text, text, text, text) TO authenticated, service_role;
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE DEFAULT ('RW-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  user_id uuid NOT NULL,
  customer_name text NOT NULL,
  phone text NOT NULL,
  area text NOT NULL,
  block text NOT NULL,
  street text NOT NULL,
  house text NOT NULL,
  notes text,
  payment_method text NOT NULL DEFAULT 'cod' CHECK (payment_method IN ('knet', 'cod')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'processing', 'delivered', 'cancelled')),
  subtotal_fils integer NOT NULL CHECK (subtotal_fils >= 0),
  delivery_fils integer NOT NULL CHECK (delivery_fils >= 0),
  total_fils integer NOT NULL CHECK (total_fils >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can read all orders" ON public.orders FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update orders" ON public.orders FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete orders" ON public.orders FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  unit_price_fils integer NOT NULL CHECK (unit_price_fils >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers can read their own order items" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));
CREATE POLICY "Admins can read all order items" ON public.order_items FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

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
  IF p_payment_method <> 'cod' THEN
    RAISE EXCEPTION 'Online payment is not enabled';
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
    'cod', 'pending', v_subtotal, v_delivery, v_subtotal + v_delivery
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

CREATE INDEX orders_user_id_created_at_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX orders_status_created_at_idx ON public.orders (status, created_at DESC);
CREATE INDEX order_items_order_id_idx ON public.order_items (order_id);
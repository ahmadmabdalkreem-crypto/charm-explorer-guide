
-- Brands
CREATE TABLE public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  tagline_ar text,
  tagline_en text,
  description_ar text,
  description_en text,
  image_key text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.brands TO anon, authenticated;
GRANT ALL ON public.brands TO service_role;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Brands are public" ON public.brands FOR SELECT USING (true);

-- Products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  brand_id uuid NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  description_ar text,
  description_en text,
  size_ar text,
  size_en text,
  price_fils int NOT NULL,
  compare_at_fils int,
  image_key text NOT NULL,
  is_featured boolean NOT NULL DEFAULT false,
  is_bestseller boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_brand_idx ON public.products(brand_id);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Products are public" ON public.products FOR SELECT USING (true);

-- Cart
CREATE TABLE public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity int NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own cart" ON public.cart_items FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Wishlist
CREATE TABLE public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, product_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlist_items TO authenticated;
GRANT ALL ON public.wishlist_items TO service_role;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own wishlist" ON public.wishlist_items FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Seed brands
INSERT INTO public.brands (slug, name_ar, name_en, tagline_ar, tagline_en, description_ar, description_en, image_key, sort_order) VALUES
  ('rawdatain', 'الروضتين', 'AlRawdatain', 'مياه الكويت منذ 1980', 'Kuwait''s water since 1980', 'مياه معدنية طبيعية من حقل الروضتين شمال الكويت.', 'Natural mineral water from the Rawdatain aquifer in northern Kuwait.', 'brand-rawdatain', 1),
  ('abyar', 'أبيار', 'Abyar', 'مياه نقية للعائلة', 'Pure water for the family', 'مياه شرب معبأة للاستخدام اليومي.', 'Everyday bottled drinking water.', 'brand-abyar', 2),
  ('watani', 'وطني', 'Watani', 'مياهنا، فخرنا', 'Our water, our pride', 'مياه محلية بأسعار مناسبة لكل بيت.', 'Local water at a price for every home.', 'brand-watani', 3),
  ('bloom', 'بلوم', 'Bloom', 'زجاج فاخر للضيافة', 'Premium glass for hospitality', 'زجاجات زجاجية أنيقة لتجارب الضيافة الراقية.', 'Elegant glass bottles for premium hospitality moments.', 'brand-bloom', 4),
  ('bared', 'مشروب بارد', 'Bared', 'مشروبات مبردة ومنعشة', 'Cool refreshing drinks', 'تشكيلة من المشروبات الباردة والمنعشة.', 'A range of chilled refreshing beverages.', 'brand-bared', 5);

-- Seed products
WITH b AS (SELECT id, slug FROM public.brands)
INSERT INTO public.products (slug, brand_id, name_ar, name_en, description_ar, description_en, size_ar, size_en, price_fils, compare_at_fils, image_key, is_featured, is_bestseller, sort_order) VALUES
  -- Rawdatain (12)
  ('rawdatain-330ml-24', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 330 مل - كرتون 24', 'AlRawdatain 330ml - Case of 24', 'كرتون 24 زجاجة، مثالي للاستخدام اليومي', 'Case of 24 bottles, perfect for daily use', '24 × 330 مل', '24 × 330ml', 3500, 4500, 'product-case-24', true, true, 1),
  ('rawdatain-500ml-24', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 500 مل - كرتون 24', 'AlRawdatain 500ml - Case of 24', 'كرتون 24 زجاجة سعة 500 مل', 'Case of 24 bottles, 500ml each', '24 × 500 مل', '24 × 500ml', 4750, 6000, 'product-case-24', true, true, 2),
  ('rawdatain-1500ml-12', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 1.5 لتر - كرتون 12', 'AlRawdatain 1.5L - Case of 12', 'كرتون 12 زجاجة سعة 1.5 لتر', 'Case of 12 bottles, 1.5L each', '12 × 1.5 لتر', '12 × 1.5L', 5250, null, 'product-case-24', false, true, 3),
  ('rawdatain-summer-1', (SELECT id FROM b WHERE slug='rawdatain'), 'عرض صيف الروضتين 1', 'Rawdatain Summer Bundle 1', 'باقة صيفية موفرة', 'A cool summer saver bundle', 'كرتون', 'Bundle', 7000, 14000, 'product-case-24', true, false, 4),
  ('rawdatain-summer-2', (SELECT id FROM b WHERE slug='rawdatain'), 'عرض صيف الروضتين 2', 'Rawdatain Summer Bundle 2', 'باقة عرض خاص', 'Special offer bundle', 'كرتون', 'Bundle', 6000, 12000, 'product-case-24', true, false, 5),
  ('rawdatain-summer-3', (SELECT id FROM b WHERE slug='rawdatain'), 'عرض صيف الروضتين 3', 'Rawdatain Summer Bundle 3', 'باقة عرض خاص', 'Special offer bundle', 'كرتون', 'Bundle', 7750, 15500, 'product-case-24', false, false, 6),
  ('rawdatain-summer-4', (SELECT id FROM b WHERE slug='rawdatain'), 'عرض صيف الروضتين 4', 'Rawdatain Summer Bundle 4', 'باقة كبيرة موفرة', 'Big value bundle', 'كرتون', 'Bundle', 9375, 18750, 'product-case-24', false, false, 7),
  ('rawdatain-summer-5', (SELECT id FROM b WHERE slug='rawdatain'), 'عرض صيف الروضتين 5', 'Rawdatain Summer Bundle 5', 'باقة عرض خاص', 'Special offer bundle', 'كرتون', 'Bundle', 6000, 12000, 'product-case-24', false, false, 8),
  ('rawdatain-200ml-40', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 200 مل - كرتون 40', 'AlRawdatain 200ml - Case of 40', 'العبوة الصغيرة، مناسبة للاجتماعات', 'Small bottles ideal for meetings', '40 × 200 مل', '40 × 200ml', 3250, null, 'product-case-24', false, false, 9),
  ('rawdatain-5l-4', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 5 لتر - كرتون 4', 'AlRawdatain 5L - Case of 4', 'العبوة العائلية الكبيرة', 'Family-size large bottles', '4 × 5 لتر', '4 × 5L', 3750, null, 'product-case-24', false, false, 10),
  ('rawdatain-330ml-single', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 330 مل - قطعة', 'AlRawdatain 330ml - Single', 'زجاجة مفردة', 'Single bottle', '330 مل', '330ml', 150, null, 'product-case-24', false, false, 11),
  ('rawdatain-1500ml-single', (SELECT id FROM b WHERE slug='rawdatain'), 'الروضتين 1.5 لتر - قطعة', 'AlRawdatain 1.5L - Single', 'زجاجة مفردة', 'Single bottle', '1.5 لتر', '1.5L', 450, null, 'product-case-24', false, false, 12),
  -- Abyar (4)
  ('abyar-330ml-24', (SELECT id FROM b WHERE slug='abyar'), 'أبيار 330 مل - كرتون 24', 'Abyar 330ml - Case of 24', 'مياه أبيار سعة 330 مل، كرتون 24 زجاجة', 'Abyar 330ml, case of 24 bottles', '24 × 330 مل', '24 × 330ml', 2750, 3500, 'product-case-24', true, true, 1),
  ('abyar-500ml-24', (SELECT id FROM b WHERE slug='abyar'), 'أبيار 500 مل - كرتون 24', 'Abyar 500ml - Case of 24', 'كرتون 24 زجاجة سعة 500 مل', 'Case of 24 bottles, 500ml each', '24 × 500 مل', '24 × 500ml', 3500, null, 'product-case-24', false, true, 2),
  ('abyar-1500ml-12', (SELECT id FROM b WHERE slug='abyar'), 'أبيار 1.5 لتر - كرتون 12', 'Abyar 1.5L - Case of 12', 'كرتون 12 زجاجة سعة 1.5 لتر', 'Case of 12, 1.5L each', '12 × 1.5 لتر', '12 × 1.5L', 4250, null, 'product-case-24', false, false, 3),
  ('abyar-5l-4', (SELECT id FROM b WHERE slug='abyar'), 'أبيار 5 لتر - كرتون 4', 'Abyar 5L - Case of 4', 'العبوة العائلية', 'Family-size bottles', '4 × 5 لتر', '4 × 5L', 3000, null, 'product-case-24', false, false, 4),
  -- Watani (4)
  ('watani-330ml-24', (SELECT id FROM b WHERE slug='watani'), 'وطني 330 مل - كرتون 24', 'Watani 330ml - Case of 24', 'كرتون 24 زجاجة، السعر المناسب', 'Case of 24 at the right price', '24 × 330 مل', '24 × 330ml', 2250, 3000, 'product-case-24', true, true, 1),
  ('watani-500ml-24', (SELECT id FROM b WHERE slug='watani'), 'وطني 500 مل - كرتون 24', 'Watani 500ml - Case of 24', 'مياه وطني الاقتصادية', 'Watani value pack', '24 × 500 مل', '24 × 500ml', 2750, null, 'product-case-24', false, false, 2),
  ('watani-1500ml-12', (SELECT id FROM b WHERE slug='watani'), 'وطني 1.5 لتر - كرتون 12', 'Watani 1.5L - Case of 12', 'كرتون 12 زجاجة', 'Case of 12 bottles', '12 × 1.5 لتر', '12 × 1.5L', 3500, null, 'product-case-24', false, false, 3),
  ('watani-200ml-40', (SELECT id FROM b WHERE slug='watani'), 'وطني 200 مل - كرتون 40', 'Watani 200ml - Case of 40', 'العبوة الصغيرة', 'Small bottles', '40 × 200 مل', '40 × 200ml', 2500, null, 'product-case-24', false, false, 4),
  -- Bloom (2)
  ('bloom-glass-330ml-12', (SELECT id FROM b WHERE slug='bloom'), 'بلوم زجاج 330 مل - كرتون 12', 'Bloom Glass 330ml - Case of 12', 'زجاجات زجاجية فاخرة للضيافة', 'Premium glass bottles for hospitality', '12 × 330 مل', '12 × 330ml', 6750, null, 'product-glass', true, true, 1),
  ('bloom-glass-750ml-6', (SELECT id FROM b WHERE slug='bloom'), 'بلوم زجاج 750 مل - كرتون 6', 'Bloom Glass 750ml - Case of 6', 'زجاجة كبيرة للطاولة', 'Table-size glass bottle', '6 × 750 مل', '6 × 750ml', 5250, null, 'product-glass', false, true, 2),
  -- Bared (9)
  ('bared-orange-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد برتقال 330 مل', 'Bared Orange 330ml', 'مشروب برتقال بارد ومنعش', 'Chilled refreshing orange drink', '330 مل', '330ml', 300, null, 'product-can', true, true, 1),
  ('bared-lemon-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد ليمون 330 مل', 'Bared Lemon 330ml', 'مشروب ليمون بارد', 'Chilled lemon drink', '330 مل', '330ml', 300, null, 'product-can', true, false, 2),
  ('bared-mango-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد مانجو 330 مل', 'Bared Mango 330ml', 'مشروب مانجو بارد', 'Chilled mango drink', '330 مل', '330ml', 350, null, 'product-can', false, true, 3),
  ('bared-mint-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد نعناع 330 مل', 'Bared Mint 330ml', 'مشروب نعناع منعش', 'Refreshing mint drink', '330 مل', '330ml', 325, null, 'product-can', false, false, 4),
  ('bared-mixed-6', (SELECT id FROM b WHERE slug='bared'), 'بارد تشكيلة - 6 عبوات', 'Bared Mixed - 6 Pack', 'تشكيلة من النكهات', 'Mixed flavors pack', '6 × 330 مل', '6 × 330ml', 1750, 2100, 'product-can', true, true, 5),
  ('bared-cola-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد كولا 330 مل', 'Bared Cola 330ml', 'مشروب كولا بارد', 'Chilled cola', '330 مل', '330ml', 275, null, 'product-can', false, false, 6),
  ('bared-strawberry-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد فراولة 330 مل', 'Bared Strawberry 330ml', 'مشروب فراولة بارد', 'Chilled strawberry drink', '330 مل', '330ml', 350, null, 'product-can', false, false, 7),
  ('bared-apple-330ml', (SELECT id FROM b WHERE slug='bared'), 'بارد تفاح 330 مل', 'Bared Apple 330ml', 'مشروب تفاح بارد', 'Chilled apple drink', '330 مل', '330ml', 300, null, 'product-can', false, false, 8),
  ('bared-family-12', (SELECT id FROM b WHERE slug='bared'), 'بارد عائلي - 12 عبوة', 'Bared Family - 12 Pack', 'العبوة العائلية من مشروبات بارد', 'Family pack of Bared drinks', '12 × 330 مل', '12 × 330ml', 3250, 3900, 'product-can', false, false, 9);

/*
# CakeCraft marketplace schema (idempotent re-apply)

1. New Tables
- `profiles` (user profile with display name, auto-created on sign-up)
- `chef_verifications` (confectioner verification documents and verified badge)
- `orders` (cake orders with full spec, status open/discussion/in_work)
- `messages` (chat messages inside a deal, with optional price proposal)
2. Functions & Triggers
- `handle_new_user`: creates a profile for each new auth user
- `set_chef_verified`: derives the verified badge from submitted documents
- `orders_before_insert`: normalizes new orders (status open, no chef)
- `take_order` / `confirm_order` / `cancel_deal`: deal-room actions with server-side rules
3. Security
- RLS enabled on all tables; authenticated-scoped policies, public feed readable by anon
- Private storage bucket `verification-docs`, each chef reaches only their own folder
4. Notes
- Seeds 4 sample orders in Brest with explicit fixed UUIDs (ON CONFLICT DO NOTHING)
- Realtime publication includes orders and messages
- Everything is guarded with IF NOT EXISTS / DROP IF EXISTS so replaying is safe
*/

INSERT INTO storage.buckets (id, name, public) VALUES ('verification-docs', 'verification-docs', false)
ON CONFLICT (id) DO NOTHING;

-- Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Пользователь' CHECK (char_length(display_name) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (display_name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()));
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    left(coalesce(
      nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
      nullif(btrim(NEW.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(coalesce(NEW.email, ''), '@', 1), ''),
      'Пользователь'), 60)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- never block sign-up
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Confectioner verification (mock: auto-approved once both documents are submitted)
CREATE TABLE IF NOT EXISTS public.chef_verifications (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  registration_path text,
  medical_path text,
  submitted boolean NOT NULL DEFAULT false,
  verified boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.chef_verifications TO authenticated;
GRANT ALL ON public.chef_verifications TO service_role;
ALTER TABLE public.chef_verifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Chefs read own verification" ON public.chef_verifications;
CREATE POLICY "Chefs read own verification" ON public.chef_verifications FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Chefs create own verification" ON public.chef_verifications;
CREATE POLICY "Chefs create own verification" ON public.chef_verifications FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Chefs update own verification" ON public.chef_verifications;
CREATE POLICY "Chefs update own verification" ON public.chef_verifications FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.set_chef_verified() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  -- The badge is never taken from the client: it is derived here.
  NEW.verified := NEW.submitted AND NEW.registration_path IS NOT NULL AND NEW.medical_path IS NOT NULL;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.set_chef_verified() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS chef_verifications_set_verified ON public.chef_verifications;
CREATE TRIGGER chef_verifications_set_verified BEFORE INSERT OR UPDATE ON public.chef_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_chef_verified();

-- Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name text NOT NULL DEFAULT 'Заказчик',
  location text NOT NULL DEFAULT 'Брест' CHECK (char_length(location) <= 80),
  dessert_type text NOT NULL CHECK (dessert_type IN ('bento', 'classic', 'mousse', 'cupcakes')),
  size text NOT NULL CHECK (char_length(size) <= 20),
  flavors text[] NOT NULL CHECK (cardinality(flavors) BETWEEN 1 AND 2),
  texture text NOT NULL CHECK (char_length(texture) <= 30),
  color text NOT NULL CHECK (char_length(color) <= 30),
  styles text[] NOT NULL DEFAULT '{}' CHECK (cardinality(styles) <= 5),
  inscription text NOT NULL DEFAULT '' CHECK (char_length(inscription) <= 60),
  deadline date NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'discussion', 'in_work')),
  chef_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  chef_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_customer_id_idx ON public.orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_chef_id_idx ON public.orders (chef_id, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON public.orders (status, created_at DESC);
GRANT SELECT ON public.orders TO anon, authenticated;
GRANT INSERT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone sees the public feed" ON public.orders;
CREATE POLICY "Anyone sees the public feed" ON public.orders FOR SELECT TO anon
  USING (status IN ('open', 'discussion'));
DROP POLICY IF EXISTS "Signed-in users see the feed and their own orders" ON public.orders;
CREATE POLICY "Signed-in users see the feed and their own orders" ON public.orders FOR SELECT TO authenticated
  USING (status IN ('open', 'discussion') OR customer_id = (select auth.uid()) OR chef_id = (select auth.uid()));
DROP POLICY IF EXISTS "Customers publish their own orders" ON public.orders;
CREATE POLICY "Customers publish their own orders" ON public.orders FOR INSERT TO authenticated
  WITH CHECK (customer_id = (select auth.uid()) AND status = 'open' AND chef_id IS NULL AND chef_name IS NULL);

-- Sample orders (fixed UUIDs, safe to replay)
INSERT INTO public.orders (id, customer_name, location, dessert_type, size, flavors, texture, color, styles, inscription, deadline, status, chef_name, created_at) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Ольга', 'Брест, Центр', 'classic', '2 кг', ARRAY['pistachio'], 'airy', 'rose', ARRAY['Ягоды', 'Надпись'], 'С днём рождения!', '2026-12-24', 'open', NULL, now() - interval '1 hour'),
  ('00000000-0000-4000-8000-000000000002', 'Дмитрий', 'Брест, Речица', 'bento', '450 г', ARRAY['snickers'], 'dense', 'chocolate', ARRAY['Минимализм', 'Надпись'], 'Люблю тебя', '2026-12-20', 'open', NULL, now() - interval '2 hours'),
  ('00000000-0000-4000-8000-000000000003', 'Кристина', 'Брест, Восток', 'mousse', '1,5 кг', ARRAY['mango'], 'mousse', 'sky', ARRAY['Акварель'], '', '2026-12-31', 'discussion', 'Алеся Ковальчук', now() - interval '3 hours'),
  ('00000000-0000-4000-8000-000000000004', 'Виктория', 'Брест, Ковалёво', 'cupcakes', '12 шт', ARRAY['redvelvet', 'vanilla'], 'airy', 'lavender', ARRAY['Ягоды', '3D-декор'], '', '2027-01-07', 'open', NULL, now() - interval '4 hours')
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.orders_before_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  NEW.status := 'open';
  NEW.chef_id := NULL;
  NEW.chef_name := NULL;
  NEW.created_at := now();
  NEW.customer_name := coalesce((SELECT display_name FROM public.profiles WHERE id = NEW.customer_id), 'Заказчик');
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.orders_before_insert() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS orders_before_insert ON public.orders;
CREATE TRIGGER orders_before_insert BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_before_insert();

-- Chat messages
CREATE TABLE IF NOT EXISTS public.messages (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  author text NOT NULL CHECK (author IN ('customer', 'chef')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  price numeric(10, 2),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_order_id_idx ON public.messages (order_id, created_at);
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Deal participants read messages" ON public.messages;
CREATE POLICY "Deal participants read messages" ON public.messages FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders WHERE customer_id = (select auth.uid()) OR chef_id = (select auth.uid())));
DROP POLICY IF EXISTS "Deal participants send messages" ON public.messages;
CREATE POLICY "Deal participants send messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (select auth.uid())
    AND price IS NULL
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND o.status IN ('discussion', 'in_work')
        AND ((author = 'chef' AND o.chef_id = (select auth.uid()))
          OR (author = 'customer' AND o.customer_id = (select auth.uid())))
    )
  );

-- Order actions
CREATE OR REPLACE FUNCTION public.take_order(p_order_id uuid, p_price numeric, p_message text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_name text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF p_price IS NULL OR p_price <= 0 OR p_price > 100000 THEN RAISE EXCEPTION 'invalid_price'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.chef_verifications WHERE user_id = v_uid AND verified) THEN
    RAISE EXCEPTION 'not_verified';
  END IF;
  SELECT display_name INTO v_name FROM public.profiles WHERE id = v_uid;
  UPDATE public.orders
     SET status = 'discussion', chef_id = v_uid, chef_name = coalesce(v_name, 'Кондитер')
   WHERE id = p_order_id AND status = 'open';
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_available'; END IF;
  INSERT INTO public.messages (order_id, sender_id, author, body, price)
  VALUES (p_order_id, v_uid, 'chef',
          left(coalesce(nullif(btrim(p_message), ''), 'Здравствуйте! Готов(а) взяться за ваш заказ.'), 2000),
          round(p_price, 2));
END $$;

CREATE OR REPLACE FUNCTION public.confirm_order(p_order_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  UPDATE public.orders SET status = 'in_work'
   WHERE id = p_order_id AND status = 'discussion' AND (customer_id = v_uid OR chef_id = v_uid);
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_available'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_deal(p_order_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  UPDATE public.orders SET status = 'open', chef_id = NULL, chef_name = NULL
   WHERE id = p_order_id AND status IN ('discussion', 'in_work') AND (customer_id = v_uid OR chef_id = v_uid);
  IF NOT FOUND THEN RAISE EXCEPTION 'order_not_available'; END IF;
  DELETE FROM public.messages WHERE order_id = p_order_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.take_order(uuid, numeric, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.confirm_order(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.cancel_deal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.take_order(uuid, numeric, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_order(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_deal(uuid) TO authenticated, service_role;

-- Live updates (guard against duplicate publication entries)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Verification documents: each confectioner reaches only their own folder
DROP POLICY IF EXISTS "Chefs read own verification docs" ON storage.objects;
CREATE POLICY "Chefs read own verification docs" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
DROP POLICY IF EXISTS "Chefs upload own verification docs" ON storage.objects;
CREATE POLICY "Chefs upload own verification docs" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
DROP POLICY IF EXISTS "Chefs replace own verification docs" ON storage.objects;
CREATE POLICY "Chefs replace own verification docs" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = (select auth.uid())::text)
  WITH CHECK (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
DROP POLICY IF EXISTS "Chefs delete own verification docs" ON storage.objects;
CREATE POLICY "Chefs delete own verification docs" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'verification-docs' AND (storage.foldername(name))[1] = (select auth.uid())::text);
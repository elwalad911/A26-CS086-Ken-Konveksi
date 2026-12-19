-- =====================================================================
-- Migration : 20261218134135_sync_backend_schema_and_users
-- Name      : sync_backend_schema_and_users
-- Fase      : 2B — Applied via Supabase MCP apply_migration
-- Sifat     : PURE DDL, additive-only.
--             Tidak ada DROP / TRUNCATE / RENAME / DML.
--             Aman dijalankan ulang (idempotent).
-- Prasyarat : public.users BELUM ada (terverifikasi null),
--             tabel target lain 0 baris,
--             public.set_updated_at() sudah ada.
-- Penyesuaian: #1 uq_product_images_product_url_hash (md5),
--              #2 idx_chat_messages_reply_to.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) public.products — kolom katalog yang hilang
-- ---------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS min_order integer NOT NULL DEFAULT 12,
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS supports_long_sleeve boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS long_sleeve_surcharge integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS supports_zipper boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS estimated_days_min integer NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS estimated_days_max integer NOT NULL DEFAULT 14,
  ADD COLUMN IF NOT EXISTS default_print_method varchar(40) NOT NULL DEFAULT 'polos',
  ADD COLUMN IF NOT EXISTS highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS aliases text[] NOT NULL DEFAULT '{}'::text[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_min_order_positive'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_min_order_positive CHECK (min_order > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_long_sleeve_surcharge_nonnegative'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_long_sleeve_surcharge_nonnegative
      CHECK (long_sleeve_surcharge >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_estimated_days_range'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_estimated_days_range
      CHECK (estimated_days_min > 0 AND estimated_days_max >= estimated_days_min);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_default_print_method_not_blank'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_default_print_method_not_blank
      CHECK (length(btrim(default_print_method)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_highlights_is_array'
      AND conrelid = 'public.products'::regclass
  ) THEN
    ALTER TABLE public.products
      ADD CONSTRAINT products_highlights_is_array
      CHECK (jsonb_typeof(highlights) = 'array');
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 2) public.materials — identitas bahan + atribut tampilan
--    CATATAN: tabel harus 0 baris (terverifikasi) agar NOT NULL aman.
-- ---------------------------------------------------------------------
ALTER TABLE public.materials
  ADD COLUMN IF NOT EXISTS code varchar(60) NOT NULL,
  ADD COLUMN IF NOT EXISTS category_suitability text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS thickness text,
  ADD COLUMN IF NOT EXISTS gsm text,
  ADD COLUMN IF NOT EXISTS best_for text;

-- No-op pada apply pertama (kolom sudah NOT NULL), tetapi merekonsiliasi
-- bila kolom pernah dibuat nullable pada percobaan parsial.
ALTER TABLE public.materials ALTER COLUMN code SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'materials_code_key'
      AND conrelid = 'public.materials'::regclass
  ) THEN
    ALTER TABLE public.materials
      ADD CONSTRAINT materials_code_key UNIQUE (code);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'materials_code_not_blank'
      AND conrelid = 'public.materials'::regclass
  ) THEN
    ALTER TABLE public.materials
      ADD CONSTRAINT materials_code_not_blank CHECK (length(btrim(code)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'materials_code_lower_trim'
      AND conrelid = 'public.materials'::regclass
  ) THEN
    ALTER TABLE public.materials
      ADD CONSTRAINT materials_code_lower_trim CHECK (code = lower(btrim(code)));
  END IF;
END $$;

-- ---------------------------------------------------------------------
-- 3) Idempotency guard seed: product_images & pricing_rules
-- ---------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_images_product_url_hash
  ON public.product_images (product_id, md5(image_url));

CREATE UNIQUE INDEX IF NOT EXISTS uq_pricing_rules_active_lookup
  ON public.pricing_rules (
    product_id,
    COALESCE(material_id, 0),
    min_quantity,
    COALESCE(max_quantity, -1)
  )
  WHERE is_active = true;

-- ---------------------------------------------------------------------
-- 4) public.chat_sessions & public.chat_messages
-- ---------------------------------------------------------------------
ALTER TABLE public.chat_sessions
  ADD COLUMN IF NOT EXISTS external_id text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_external_id_key'
      AND conrelid = 'public.chat_sessions'::regclass
  ) THEN
    ALTER TABLE public.chat_sessions
      ADD CONSTRAINT chat_sessions_external_id_key UNIQUE (external_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_sessions_external_id_not_blank'
      AND conrelid = 'public.chat_sessions'::regclass
  ) THEN
    ALTER TABLE public.chat_sessions
      ADD CONSTRAINT chat_sessions_external_id_not_blank
      CHECK (external_id IS NULL OR length(btrim(external_id)) > 0);
  END IF;
END $$;

ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS sources_used jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS reply_to_message_id bigint;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_messages_reply_to_fk'
      AND conrelid = 'public.chat_messages'::regclass
  ) THEN
    ALTER TABLE public.chat_messages
      ADD CONSTRAINT chat_messages_reply_to_fk
      FOREIGN KEY (reply_to_message_id)
      REFERENCES public.chat_messages(id)
      ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_messages_sources_used_is_array'
      AND conrelid = 'public.chat_messages'::regclass
  ) THEN
    ALTER TABLE public.chat_messages
      ADD CONSTRAINT chat_messages_sources_used_is_array
      CHECK (jsonb_typeof(sources_used) = 'array');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'chat_messages_reply_to_not_self'
      AND conrelid = 'public.chat_messages'::regclass
  ) THEN
    ALTER TABLE public.chat_messages
      ADD CONSTRAINT chat_messages_reply_to_not_self
      CHECK (reply_to_message_id IS NULL OR reply_to_message_id <> id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_chat_messages_reply_to
  ON public.chat_messages (reply_to_message_id)
  WHERE reply_to_message_id IS NOT NULL;

-- ---------------------------------------------------------------------
-- 5) public.users — auth scrypt + hardened RLS (default-deny)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id bigint GENERATED BY DEFAULT AS IDENTITY,
  email varchar(255) NOT NULL,
  password_hash text NOT NULL,
  name varchar(150) NOT NULL DEFAULT 'Admin Ken Konveksi',
  role varchar(20) NOT NULL DEFAULT 'admin',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_pkey' AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_email_key' AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users ADD CONSTRAINT users_email_key UNIQUE (email);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_email_not_blank_lower'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_email_not_blank_lower
      CHECK (length(btrim(email)) > 0 AND email = lower(btrim(email)));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_password_hash_not_blank'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_password_hash_not_blank
      CHECK (length(btrim(password_hash)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_name_not_blank'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_name_not_blank CHECK (length(btrim(name)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_role_check'
      AND conrelid = 'public.users'::regclass
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT users_role_check
      CHECK (role IN ('admin', 'owner', 'staff'));
  END IF;
END $$;

CREATE OR REPLACE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.users FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON TABLE public.users
  TO service_role;

DO $$
DECLARE
  seq_name text;
BEGIN
  seq_name := pg_get_serial_sequence('public.users', 'id');
  IF seq_name IS NOT NULL THEN
    EXECUTE format(
      'REVOKE ALL ON SEQUENCE %s FROM PUBLIC, anon, authenticated',
      seq_name
    );
    EXECUTE format(
      'GRANT SELECT, USAGE ON SEQUENCE %s TO service_role',
      seq_name
    );
  END IF;
END $$;

-- =====================================================================
-- Migration : 20261220020000_sync_ds_catalog_and_storage
-- Name      : sync_ds_catalog_and_storage
-- Sifat     : Idempotent. Menyelaraskan skema database dengan dataset DS
--             (ai-ml/data/*.csv) dan menyiapkan Supabase Storage untuk
--             foto produk/portofolio.
--
-- Perubahan:
-- 1) products: tambah product_code, model, drive_file_id.
-- 2) pricing_rules: product_id boleh NULL untuk aturan GLOBAL, tambah
--    rule_code, component_name, service_type, material_provider,
--    status_rule, unit + constraint/index pendukung.
-- 3) Supabase Storage: bucket product-images & portfolio-images
--    (publik baca, tulis service_role, 5 MB, jpeg/png/webp).
--    Dibungkus blok DO agar aman bila schema storage tidak tersedia
--    (mis. PostgreSQL lokal tanpa Supabase Storage).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) public.products: kolom tambahan dataset DS
-- ---------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS product_code varchar(20),
  ADD COLUMN IF NOT EXISTS model varchar(120),
  ADD COLUMN IF NOT EXISTS drive_file_id varchar(200);

CREATE UNIQUE INDEX IF NOT EXISTS uq_products_product_code
  ON public.products (product_code)
  WHERE product_code IS NOT NULL;

COMMENT ON COLUMN public.products.product_code IS
  'Kode produk dataset DS (PR001–PR033). Alias lookup utama katalog.';
COMMENT ON COLUMN public.products.model IS
  'Nama model produk pada katalog.csv (mis. Boardshort, Windbreaker).';
COMMENT ON COLUMN public.products.drive_file_id IS
  'ID file Google Drive sumber foto produk (referensi aset, bukan URL publik).';

-- ---------------------------------------------------------------------
-- 2) public.pricing_rules: dukungan aturan DS + aturan GLOBAL
-- ---------------------------------------------------------------------
ALTER TABLE public.pricing_rules
  ALTER COLUMN product_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS rule_code varchar(20),
  ADD COLUMN IF NOT EXISTS component_name varchar(150),
  ADD COLUMN IF NOT EXISTS service_type varchar(30),
  ADD COLUMN IF NOT EXISTS material_provider varchar(30),
  ADD COLUMN IF NOT EXISTS status_rule varchar(30),
  ADD COLUMN IF NOT EXISTS unit varchar(30);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'pricing_rules_global_requires_rule_code'
       AND conrelid = 'public.pricing_rules'::regclass
  ) THEN
    ALTER TABLE public.pricing_rules
      ADD CONSTRAINT pricing_rules_global_requires_rule_code
      CHECK (product_id IS NOT NULL OR rule_code IS NOT NULL);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'pricing_rules_service_type_check'
       AND conrelid = 'public.pricing_rules'::regclass
  ) THEN
    ALTER TABLE public.pricing_rules
      ADD CONSTRAINT pricing_rules_service_type_check
      CHECK (
        service_type IS NULL OR service_type IN (
          'produksi', 'stok', 'ongkos_proses', 'jasa_bordir', 'file_bordir'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'pricing_rules_material_provider_check'
       AND conrelid = 'public.pricing_rules'::regclass
  ) THEN
    ALTER TABLE public.pricing_rules
      ADD CONSTRAINT pricing_rules_material_provider_check
      CHECK (
        material_provider IS NULL OR material_provider IN (
          'konveksi', 'pelanggan', 'tidak_tercatat', 'semua'
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'pricing_rules_status_rule_check'
       AND conrelid = 'public.pricing_rules'::regclass
  ) THEN
    ALTER TABLE public.pricing_rules
      ADD CONSTRAINT pricing_rules_status_rule_check
      CHECK (
        status_rule IS NULL OR status_rule IN (
          'terkunci', 'perlu_konfirmasi', 'estimasi_faq',
          'estimasi_simulasi', 'estimasi_pasar'
        )
      );
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pricing_rules_rule_code
  ON public.pricing_rules (rule_code)
  WHERE rule_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pricing_rules_product_active
  ON public.pricing_rules (product_id)
  WHERE is_active = true;

COMMENT ON COLUMN public.pricing_rules.rule_code IS
  'Kode aturan dataset DS (RL001–RL037, RL024 tidak ada). Unik bila terisi.';
COMMENT ON COLUMN public.pricing_rules.component_name IS
  'Nama komponen biaya pada aturan_harga_tunggal.csv.';
COMMENT ON COLUMN public.pricing_rules.service_type IS
  'Jenis layanan: produksi, stok, ongkos_proses, jasa_bordir, file_bordir.';
COMMENT ON COLUMN public.pricing_rules.material_provider IS
  'Penyedia bahan: konveksi, pelanggan, tidak_tercatat, semua.';
COMMENT ON COLUMN public.pricing_rules.status_rule IS
  'Status harga DS: terkunci, perlu_konfirmasi, estimasi_faq, estimasi_simulasi, estimasi_pasar.';
COMMENT ON COLUMN public.pricing_rules.unit IS
  'Satuan tarif DS (mis. pcs, desain, order).';

-- ---------------------------------------------------------------------
-- 3) Supabase Storage: bucket + policy
-- ---------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage'
  ) THEN
    RAISE NOTICE 'Schema storage tidak ditemukan; langkah Supabase Storage dilewati.';
    RETURN;
  END IF;

  IF to_regclass('storage.buckets') IS NULL OR to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE 'Tabel storage.buckets/storage.objects tidak lengkap; langkah Supabase Storage dilewati.';
    RETURN;
  END IF;

  EXECUTE $sql$
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES
      ('product-images', 'product-images', true, 5242880,
       ARRAY['image/jpeg', 'image/png', 'image/webp']),
      ('portfolio-images', 'portfolio-images', true, 5242880,
       ARRAY['image/jpeg', 'image/png', 'image/webp'])
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types
  $sql$;

  EXECUTE $sql$DROP POLICY IF EXISTS "Public read product images" ON storage.objects$sql$;
  EXECUTE $sql$
    CREATE POLICY "Public read product images"
      ON storage.objects FOR SELECT TO anon, authenticated
      USING (bucket_id = 'product-images')
  $sql$;

  EXECUTE $sql$DROP POLICY IF EXISTS "Public read portfolio images" ON storage.objects$sql$;
  EXECUTE $sql$
    CREATE POLICY "Public read portfolio images"
      ON storage.objects FOR SELECT TO anon, authenticated
      USING (bucket_id = 'portfolio-images')
  $sql$;

  EXECUTE $sql$DROP POLICY IF EXISTS "Service role manage product images" ON storage.objects$sql$;
  EXECUTE $sql$
    CREATE POLICY "Service role manage product images"
      ON storage.objects FOR ALL TO service_role
      USING (bucket_id = 'product-images')
      WITH CHECK (bucket_id = 'product-images')
  $sql$;

  EXECUTE $sql$DROP POLICY IF EXISTS "Service role manage portfolio images" ON storage.objects$sql$;
  EXECUTE $sql$
    CREATE POLICY "Service role manage portfolio images"
      ON storage.objects FOR ALL TO service_role
      USING (bucket_id = 'portfolio-images')
      WITH CHECK (bucket_id = 'portfolio-images')
  $sql$;
END
$$;

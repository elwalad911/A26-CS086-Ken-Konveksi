-- =====================================================================
-- Migration : 20261220025000_fix_pricing_rules_unique_index
-- Name      : fix_pricing_rules_unique_index
-- Sifat     : Additive & idempotent. Memperbaiki index unik aktif
--             pricing_rules agar aturan DS yang sah dapat aktif bersama.
--
-- Latar belakang:
-- Index lama `uq_pricing_rules_active_lookup` hanya memakai
-- (product_id, material_id, min_quantity, max_quantity). Dataset DS
-- memiliki beberapa aturan sah dengan kombinasi tersebut sama, tetapi
-- berbeda jenis layanan / penyedia bahan:
--   - PR011: produksi (RL012) vs ongkos_proses (RL013)
--   - PR017: konveksi (RL030) vs pelanggan (RL031)
--   - PR023: konveksi (RL032) vs pelanggan (RL033)
--   - Aturan GLOBAL (RL001–RL003) dengan product_id NULL.
--
-- Solusi:
-- Ganti definisi index agar menyertakan service_type dan
-- material_provider (serta COALESCE product_id agar aturan GLOBAL ikut
-- terdeteksi duplikatnya). Duplikat aturan identik tetap ditolak.
-- =====================================================================

-- 1) Nonaktifkan duplikat identik yang mungkin ada pada baris aktif
--    (mis. aturan GLOBAL lama dengan product_id NULL). Baris dengan id
--    terkecil dipertahankan.
WITH ranked AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY
        COALESCE(product_id, 0::bigint),
        COALESCE(material_id, 0::bigint),
        min_quantity,
        COALESCE(max_quantity, -1::integer),
        COALESCE(service_type, ''),
        COALESCE(material_provider, '')
      ORDER BY id ASC
    ) AS rn
  FROM public.pricing_rules
  WHERE is_active = true
)
UPDATE public.pricing_rules pr
   SET is_active = false,
       updated_at = now()
  FROM ranked r
 WHERE pr.id = r.id
   AND r.rn > 1;

-- 2) Ganti index unik lama dengan definisi baru yang sadar kolom DS.
DROP INDEX IF EXISTS public.uq_pricing_rules_active_lookup;

CREATE UNIQUE INDEX IF NOT EXISTS uq_pricing_rules_active_lookup
  ON public.pricing_rules (
    COALESCE(product_id, 0::bigint),
    COALESCE(material_id, 0::bigint),
    min_quantity,
    COALESCE(max_quantity, -1::integer),
    COALESCE(service_type, ''),
    COALESCE(material_provider, '')
  )
  WHERE is_active = true;

COMMENT ON INDEX public.uq_pricing_rules_active_lookup IS
  'Mencegah duplikat aturan pricing_rules aktif yang identik; membedakan service_type dan material_provider agar aturan DS (mis. produksi vs ongkos_proses) dapat aktif bersamaan.';

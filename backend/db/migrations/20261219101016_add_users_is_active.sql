-- =====================================================================
-- Migration : 20261219101016_add_users_is_active
-- Name      : add_users_is_active
-- Sifat     : PURE DDL, additive-only, idempotent.
--             Menambahkan kolom is_active pada public.users apabila tabel
--             sudah ada sebelum migrasi 20261218134135 dijalankan.
-- =====================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

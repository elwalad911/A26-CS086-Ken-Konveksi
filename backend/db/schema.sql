-- =====================================================================
-- KEN KONVEKSI — PostgreSQL schema
-- Jalankan otomatis oleh aplikasi (CREATE TABLE IF NOT EXISTS) atau
-- manual melalui `npm run db:init`.
-- =====================================================================

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  base_price INTEGER NOT NULL DEFAULT 0,
  min_order INTEGER NOT NULL DEFAULT 24,
  image_url TEXT NOT NULL DEFAULT '',
  recommended_fabrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category
  ON products (LOWER(category));

CREATE TABLE IF NOT EXISTS fabrics (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_suitability JSONB NOT NULL DEFAULT '[]'::jsonb,
  thickness TEXT NOT NULL DEFAULT '',
  characteristics TEXT NOT NULL DEFAULT '',
  price_modifier INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pricing_tiers (
  id BIGSERIAL PRIMARY KEY,
  min_qty INTEGER NOT NULL UNIQUE,
  max_qty INTEGER NOT NULL,
  discount_percentage NUMERIC(5, 2) NOT NULL DEFAULT 0,
  estimated_days TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_history (
  id BIGSERIAL PRIMARY KEY,
  session_id TEXT NOT NULL,
  user_message TEXT NOT NULL,
  assistant_reply TEXT NOT NULL,
  sources_used JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_history_session_id
  ON chat_history (session_id);

CREATE INDEX IF NOT EXISTS idx_chat_history_created_at
  ON chat_history (created_at DESC);

CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Admin Ken Konveksi',
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

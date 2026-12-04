const seedData = require('../../data/seedData.json');
const { isDatabaseConfigured, query } = require('./postgres');
const { ensureDatabaseSchema } = require('./schema');

const PRODUCT_COLUMNS = `
  id, slug, name, category, description, base_price, min_order,
  image_url, recommended_fabrics, is_featured
`;

const FABRIC_COLUMNS = `
  id, code, name, category_suitability, thickness, characteristics,
  price_modifier
`;

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapProductRow(row) {
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description ?? '',
    base_price: Number(row.base_price ?? 0),
    min_order: Number(row.min_order ?? 24),
    image_url: row.image_url ?? '',
    recommended_fabrics: asArray(row.recommended_fabrics),
    is_featured: Boolean(row.is_featured)
  };
}

function mapFabricRow(row) {
  return {
    id: Number(row.id),
    code: row.code,
    name: row.name,
    category_suitability: asArray(row.category_suitability),
    thickness: row.thickness ?? '',
    characteristics: row.characteristics ?? '',
    price_modifier: Number(row.price_modifier ?? 0)
  };
}

function mapPricingTierRow(row) {
  return {
    min_qty: Number(row.min_qty),
    max_qty: Number(row.max_qty),
    discount_percentage: Number(row.discount_percentage ?? 0),
    estimated_days: row.estimated_days ?? ''
  };
}

function filterProducts(products, category) {
  if (!category) return products;
  const needle = String(category).trim().toLowerCase();
  if (!needle) return products;
  return products.filter(
    (product) => product.category.toLowerCase() === needle
  );
}

function fallbackProducts(category) {
  return filterProducts(seedData.products, category);
}

function fallbackProductBySlug(slug) {
  return seedData.products.find((product) => product.slug === slug) ?? null;
}

function fallbackFabricByCode(code) {
  return seedData.fabrics.find((fabric) => fabric.code === code) ?? null;
}

async function getProducts(category) {
  if (!isDatabaseConfigured()) {
    return fallbackProducts(category);
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT ${PRODUCT_COLUMNS} FROM products ORDER BY id ASC`
    );

    if (rows.length === 0) {
      return fallbackProducts(category);
    }

    return filterProducts(rows.map(mapProductRow), category);
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil products, memakai seedData.json: ${error.message}`
    );
    return fallbackProducts(category);
  }
}

async function getProductBySlug(slug) {
  if (!isDatabaseConfigured()) {
    return fallbackProductBySlug(slug);
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = $1 LIMIT 1`,
      [slug]
    );

    if (rows.length > 0) {
      return mapProductRow(rows[0]);
    }

    const { rows: countRows } = await query(
      'SELECT COUNT(*)::int AS count FROM products'
    );

    if (countRows[0]?.count === 0) {
      return fallbackProductBySlug(slug);
    }

    return null;
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil product "${slug}", memakai seedData.json: ${error.message}`
    );
    return fallbackProductBySlug(slug);
  }
}

async function getFabrics() {
  if (!isDatabaseConfigured()) {
    return seedData.fabrics;
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT ${FABRIC_COLUMNS} FROM fabrics ORDER BY id ASC`
    );

    if (rows.length === 0) {
      return seedData.fabrics;
    }

    return rows.map(mapFabricRow);
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil fabrics, memakai seedData.json: ${error.message}`
    );
    return seedData.fabrics;
  }
}

async function getFabricByCode(code) {
  if (!isDatabaseConfigured()) {
    return fallbackFabricByCode(code);
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT ${FABRIC_COLUMNS} FROM fabrics WHERE code = $1 LIMIT 1`,
      [code]
    );

    if (rows.length > 0) {
      return mapFabricRow(rows[0]);
    }

    const { rows: countRows } = await query(
      'SELECT COUNT(*)::int AS count FROM fabrics'
    );

    if (countRows[0]?.count === 0) {
      return fallbackFabricByCode(code);
    }

    return null;
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil fabric "${code}", memakai seedData.json: ${error.message}`
    );
    return fallbackFabricByCode(code);
  }
}

async function getPricingTiers() {
  if (!isDatabaseConfigured()) {
    return seedData.pricing_tiers;
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT min_qty, max_qty, discount_percentage, estimated_days
       FROM pricing_tiers
       ORDER BY min_qty ASC`
    );

    if (rows.length === 0) {
      return seedData.pricing_tiers;
    }

    return rows.map(mapPricingTierRow);
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil pricing_tiers, memakai seedData.json: ${error.message}`
    );
    return seedData.pricing_tiers;
  }
}

module.exports = {
  getProducts,
  getProductBySlug,
  getFabrics,
  getFabricByCode,
  getPricingTiers
};

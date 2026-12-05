const {
  PRODUCTS,
  FABRICS,
  PRICING_TIERS,
  getProductById,
  getProductBySlug: findProductBySlug,
  getFabricByCode: findFabricByCode,
  getFabricById,
  filterProductsByCategory,
  toApiProduct,
  toApiFabric
} = require('../../data/catalog');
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

/**
 * Data kanonik selalu menang atas baris DB agar API, AI, dan seed tidak
 * pernah menghasilkan katalog yang berbeda. Baris DB tetap dipakai untuk
 * produk di luar katalog kanonik (jika nanti ada admin panel).
 */
function enrichProduct(product) {
  const canonical =
    getProductById(product.id) || findProductBySlug(product.slug);
  if (!canonical) return product;
  return { ...product, ...toApiProduct(canonical) };
}

function enrichFabric(fabric) {
  const canonical =
    findFabricByCode(fabric.code) || getFabricById(fabric.id);
  if (!canonical) return fabric;
  return { ...fabric, ...toApiFabric(canonical) };
}

function mapProductRow(row) {
  return enrichProduct({
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description ?? '',
    base_price: Number(row.base_price ?? 0),
    min_order: Number(row.min_order ?? 12),
    image_url: row.image_url ?? '',
    recommended_fabrics: asArray(row.recommended_fabrics),
    is_featured: Boolean(row.is_featured)
  });
}

function mapFabricRow(row) {
  return enrichFabric({
    id: Number(row.id),
    code: row.code,
    name: row.name,
    category_suitability: asArray(row.category_suitability),
    thickness: row.thickness ?? '',
    characteristics: row.characteristics ?? '',
    price_modifier: Number(row.price_modifier ?? 0)
  });
}

function mapPricingTierRow(row) {
  return {
    min_qty: Number(row.min_qty),
    max_qty: Number(row.max_qty),
    discount_percentage: Number(row.discount_percentage ?? 0),
    estimated_days: row.estimated_days ?? ''
  };
}

function fallbackProducts(category) {
  return filterProductsByCategory(PRODUCTS, category).map(toApiProduct);
}

function fallbackProductBySlug(slug) {
  const product = findProductBySlug(slug);
  return product ? toApiProduct(product) : null;
}

function fallbackFabricByCode(code) {
  const fabric = findFabricByCode(code);
  return fabric ? toApiFabric(fabric) : null;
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

    return filterProductsByCategory(rows.map(mapProductRow), category);
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil products, memakai katalog kanonik: ${error.message}`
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
    const canonical = findProductBySlug(slug);
    const targetSlug = canonical?.slug ?? slug;

    const { rows } = await query(
      `SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = $1 LIMIT 1`,
      [targetSlug]
    );

    if (rows.length > 0) {
      return mapProductRow(rows[0]);
    }

    const { rows: countRows } = await query(
      'SELECT COUNT(*)::int AS count FROM products'
    );

    if (countRows[0]?.count === 0) {
      return canonical ? toApiProduct(canonical) : null;
    }

    return null;
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil product "${slug}", memakai katalog kanonik: ${error.message}`
    );
    return fallbackProductBySlug(slug);
  }
}

async function getFabrics() {
  if (!isDatabaseConfigured()) {
    return FABRICS.map(toApiFabric);
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT ${FABRIC_COLUMNS} FROM fabrics ORDER BY id ASC`
    );

    if (rows.length === 0) {
      return FABRICS.map(toApiFabric);
    }

    return rows.map(mapFabricRow);
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil fabrics, memakai katalog kanonik: ${error.message}`
    );
    return FABRICS.map(toApiFabric);
  }
}

async function getFabricByCode(code) {
  if (!isDatabaseConfigured()) {
    return fallbackFabricByCode(code);
  }

  try {
    await ensureDatabaseSchema();
    const canonical = findFabricByCode(code);
    const targetCode = canonical?.code ?? code;

    const { rows } = await query(
      `SELECT ${FABRIC_COLUMNS} FROM fabrics WHERE code = $1 LIMIT 1`,
      [targetCode]
    );

    if (rows.length > 0) {
      return mapFabricRow(rows[0]);
    }

    const { rows: countRows } = await query(
      'SELECT COUNT(*)::int AS count FROM fabrics'
    );

    if (countRows[0]?.count === 0) {
      return canonical ? toApiFabric(canonical) : null;
    }

    return null;
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil fabric "${code}", memakai katalog kanonik: ${error.message}`
    );
    return fallbackFabricByCode(code);
  }
}

async function getPricingTiers() {
  if (!isDatabaseConfigured()) {
    return PRICING_TIERS;
  }

  try {
    await ensureDatabaseSchema();
    const { rows } = await query(
      `SELECT min_qty, max_qty, discount_percentage, estimated_days
       FROM pricing_tiers
       ORDER BY min_qty ASC`
    );

    if (rows.length === 0) {
      return PRICING_TIERS;
    }

    return rows.map(mapPricingTierRow);
  } catch (error) {
    console.warn(
      `[DB] Gagal mengambil pricing_tiers, memakai katalog kanonik: ${error.message}`
    );
    return PRICING_TIERS;
  }
}

module.exports = {
  getProducts,
  getProductBySlug,
  getFabrics,
  getFabricByCode,
  getPricingTiers
};

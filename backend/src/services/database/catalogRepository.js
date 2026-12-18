const {
  FABRICS,
  DISCOUNT_TIERS,
  PRODUCTS,
  getProductBySlug: findProductBySlug,
  getFabricByCode: findFabricByCode,
  filterProductsByCategory,
  normalizeKey,
  toApiProduct,
  toApiFabric
} = require('../../data/catalog');
const postgres = require('./postgres');

/**
 * Katalog dibaca dari 6 tabel live:
 * categories, products, product_images, materials, product_materials,
 * pricing_rules. Harga kanonik tetap berasal dari pricing_rules yang sudah
 * owner-approved dan masih berlaku.
 */
const PRODUCT_SELECT = `
  SELECT
    p.id,
    p.slug,
    p.name,
    c.slug AS category,
    p.description,
    p.min_order,
    p.is_featured,
    p.supports_long_sleeve,
    p.long_sleeve_surcharge,
    p.supports_zipper,
    p.estimated_days_min,
    p.estimated_days_max,
    p.default_print_method,
    p.highlights,
    p.aliases,
    COALESCE((
      SELECT pi.image_url
      FROM public.product_images pi
      WHERE pi.product_id = p.id
        AND pi.permission_approved = true
      ORDER BY pi.sort_order ASC, pi.id ASC
      LIMIT 1
    ), '') AS image_url,
    COALESCE((
      SELECT MIN(pr.min_unit_price)
      FROM public.pricing_rules pr
      WHERE pr.product_id = p.id
        AND pr.is_active = true
        AND pr.owner_approved = true
        AND (pr.valid_from IS NULL OR pr.valid_from <= CURRENT_DATE)
        AND (pr.valid_until IS NULL OR pr.valid_until >= CURRENT_DATE)
    ), 0) AS base_price
  FROM public.products p
  JOIN public.categories c ON c.id = p.category_id
  WHERE p.is_active = true
`;

const PRODUCT_RELATIONS_SELECT = `
  SELECT
    pm.product_id,
    pm.is_default,
    m.id AS material_id,
    m.code,
    m.name,
    COALESCE(
      (
        SELECT MIN(pr.min_unit_price)
        FROM public.pricing_rules pr
        WHERE pr.product_id = pm.product_id
          AND pr.material_id = m.id
          AND pr.is_active = true
          AND pr.owner_approved = true
          AND (pr.valid_from IS NULL OR pr.valid_from <= CURRENT_DATE)
          AND (pr.valid_until IS NULL OR pr.valid_until >= CURRENT_DATE)
      ),
      (
        SELECT MIN(pr.min_unit_price)
        FROM public.pricing_rules pr
        WHERE pr.product_id = pm.product_id
          AND pr.material_id IS NULL
          AND pr.is_active = true
          AND pr.owner_approved = true
          AND (pr.valid_from IS NULL OR pr.valid_from <= CURRENT_DATE)
          AND (pr.valid_until IS NULL OR pr.valid_until >= CURRENT_DATE)
      )
    ) AS unit_price
  FROM public.product_materials pm
  JOIN public.materials m ON m.id = pm.material_id
  WHERE pm.product_id = ANY($1::bigint[])
    AND m.is_active = true
  ORDER BY pm.product_id ASC, pm.is_default DESC, m.id ASC
`;

const FABRIC_SELECT = `
  SELECT id, code, name, category_suitability, thickness, characteristics,
         gsm, best_for
  FROM public.materials
  WHERE is_active = true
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

function toNumber(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function logDatabaseError(operation, error) {
  console.warn('[DB] Query katalog gagal, memakai fallback kanonik', {
    context: 'catalogRepository',
    operation,
    code: error?.code ?? null,
    message: error?.message ?? String(error)
  });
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

function mapProductRow(row, relations = []) {
  const compatibleFabrics = [];
  const recommendedFabrics = [];
  const fabricPrices = {};

  for (const relation of relations) {
    const code = String(relation.code);
    compatibleFabrics.push(code);
    recommendedFabrics.push(relation.name);

    const unitPrice = toNumberOrNull(relation.unit_price);
    if (unitPrice !== null) {
      fabricPrices[code] = unitPrice;
    }
  }

  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    category: row.category,
    description: row.description ?? '',
    base_price: toNumber(row.base_price, 0),
    min_order: toNumber(row.min_order, 12),
    image_url: row.image_url ?? '',
    recommended_fabrics: recommendedFabrics,
    is_featured: Boolean(row.is_featured),
    moq: toNumber(row.min_order, 12),
    compatible_fabrics: compatibleFabrics,
    fabric_prices: fabricPrices,
    default_print_method: row.default_print_method,
    supports_long_sleeve: Boolean(row.supports_long_sleeve),
    long_sleeve_surcharge: toNumber(row.long_sleeve_surcharge, 0),
    supports_zipper: Boolean(row.supports_zipper),
    estimated_days_min: toNumber(row.estimated_days_min, 7),
    estimated_days_max: toNumber(row.estimated_days_max, 14),
    highlights: asArray(row.highlights),
    aliases: asArray(row.aliases)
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
    price_modifier: 0,
    gsm: row.gsm ?? '',
    best_for: row.best_for ?? ''
  };
}

async function fetchRelationsByProduct(productIds) {
  if (productIds.length === 0) return new Map();

  const { rows } = await postgres.query(PRODUCT_RELATIONS_SELECT, [productIds]);
  const relationsByProduct = new Map();

  for (const row of rows) {
    const key = String(row.product_id);
    if (!relationsByProduct.has(key)) {
      relationsByProduct.set(key, []);
    }
    relationsByProduct.get(key).push(row);
  }

  return relationsByProduct;
}

async function getProducts(category) {
  if (!postgres.isDatabaseConfigured()) {
    return fallbackProducts(category);
  }

  try {
    const { rows } = await postgres.query(
      `${PRODUCT_SELECT} ORDER BY p.id ASC`
    );

    if (rows.length === 0) {
      return fallbackProducts(category);
    }

    const relationsByProduct = await fetchRelationsByProduct(
      rows.map((row) => row.id)
    );
    const products = rows.map((row) =>
      mapProductRow(row, relationsByProduct.get(String(row.id)) ?? [])
    );

    return filterProductsByCategory(products, category);
  } catch (error) {
    logDatabaseError('getProducts', error);
    return fallbackProducts(category);
  }
}

async function getProductBySlug(slug) {
  if (!postgres.isDatabaseConfigured()) {
    return fallbackProductBySlug(slug);
  }

  try {
    const canonical = findProductBySlug(slug);
    const targetSlug = normalizeKey(canonical?.slug ?? slug);

    if (!targetSlug) return null;

    const { rows } = await postgres.query(
      `${PRODUCT_SELECT}
         AND (p.slug = $1 OR $1 = ANY(p.aliases))
       ORDER BY p.id ASC
       LIMIT 1`,
      [targetSlug]
    );

    if (rows.length > 0) {
      const relationsByProduct = await fetchRelationsByProduct([rows[0].id]);
      return mapProductRow(
        rows[0],
        relationsByProduct.get(String(rows[0].id)) ?? []
      );
    }

    const { rows: countRows } = await postgres.query(
      'SELECT COUNT(*)::int AS count FROM public.products'
    );

    if (toNumber(countRows[0]?.count, 0) === 0) {
      return canonical ? toApiProduct(canonical) : null;
    }

    return null;
  } catch (error) {
    logDatabaseError('getProductBySlug', error);
    return fallbackProductBySlug(slug);
  }
}

async function getFabrics() {
  if (!postgres.isDatabaseConfigured()) {
    return FABRICS.map(toApiFabric);
  }

  try {
    const { rows } = await postgres.query(
      `${FABRIC_SELECT} ORDER BY id ASC`
    );

    if (rows.length === 0) {
      return FABRICS.map(toApiFabric);
    }

    return rows.map(mapFabricRow);
  } catch (error) {
    logDatabaseError('getFabrics', error);
    return FABRICS.map(toApiFabric);
  }
}

async function getFabricByCode(code) {
  if (!postgres.isDatabaseConfigured()) {
    return fallbackFabricByCode(code);
  }

  try {
    const canonical = findFabricByCode(code);
    const targetCode = normalizeKey(canonical?.code ?? code);

    if (!targetCode) return null;

    const { rows } = await postgres.query(
      `${FABRIC_SELECT}
         AND code = lower(btrim($1))
       LIMIT 1`,
      [targetCode]
    );

    if (rows.length > 0) {
      return mapFabricRow(rows[0]);
    }

    const { rows: countRows } = await postgres.query(
      'SELECT COUNT(*)::int AS count FROM public.materials'
    );

    if (toNumber(countRows[0]?.count, 0) === 0) {
      return canonical ? toApiFabric(canonical) : null;
    }

    return null;
  } catch (error) {
    logDatabaseError('getFabricByCode', error);
    return fallbackFabricByCode(code);
  }
}

async function getPricingTiers() {
  // Diskon volume adalah aturan bisnis kanonik di kode, bukan tabel legacy.
  return DISCOUNT_TIERS;
}

module.exports = {
  getProducts,
  getProductBySlug,
  getFabrics,
  getFabricByCode,
  getPricingTiers
};

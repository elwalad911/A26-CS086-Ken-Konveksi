const {
  FABRICS,
  DISCOUNT_TIERS,
  PRODUCTS,
  getProductByCode,
  getProductBySlug: findProductBySlug,
  getFabricByCode: findFabricByCode,
  getPricingOptionsForProduct,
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
    p.product_code,
    p.slug,
    p.name,
    c.slug AS category,
    c.name AS category_name,
    p.model,
    p.drive_file_id,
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
        AND pi.image_url NOT ILIKE '%placehold.co%'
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
    AND c.is_active = true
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

const PRODUCT_IMAGES_SELECT = `
  SELECT product_id, image_url, sort_order
  FROM public.product_images
  WHERE product_id = ANY($1::bigint[])
    AND permission_approved = true
    AND image_url NOT ILIKE '%placehold.co%'
  ORDER BY product_id ASC, sort_order ASC, id ASC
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

function mapProductRow(row, relations = [], images = []) {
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

  const primaryImage =
    row.image_url && !String(row.image_url).includes('placehold.co')
      ? row.image_url
      : images[0]?.image_url ?? '';
  const gallery = images
    .filter(
      (img) =>
        Number(img.sort_order) > 0 &&
        img.image_url &&
        img.image_url !== primaryImage &&
        !String(img.image_url).includes('placehold.co')
    )
    .map((img) => img.image_url);

  const canonical =
    (row.product_code ? getProductByCode(row.product_code) : null) ||
    findProductBySlug(row.slug) ||
    findProductBySlug(row.product_code);
  const pricingOptions = canonical
    ? getPricingOptionsForProduct(canonical.slug)
    : [];

  return {
    id: Number(row.id),
    product_code: row.product_code ?? canonical?.product_code ?? null,
    slug: row.slug,
    name: row.name,
    category: row.category,
    category_name: row.category_name ?? canonical?.category_name ?? row.category,
    model: row.model ?? canonical?.model ?? null,
    material: canonical?.material ?? null,
    material_code: canonical?.material_code ?? compatibleFabrics[0] ?? null,
    drive_file_id: row.drive_file_id ?? canonical?.drive_file_id ?? null,
    drive_url: canonical?.drive_url ?? null,
    description: row.description ?? '',
    base_price: toNumber(row.base_price, 0),
    min_order: toNumber(row.min_order, 12),
    image_url: primaryImage,
    gallery,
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
    aliases: asArray(row.aliases),
    pricing_options: pricingOptions,
    pricing_status: pricingOptions[0]?.status_rule ?? null,
    service_types: canonical?.service_types ?? []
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

async function fetchImagesByProduct(productIds, queryFn = postgres.query) {
  if (productIds.length === 0) return new Map();

  const { rows } = await queryFn(PRODUCT_IMAGES_SELECT, [productIds]);
  const imagesByProduct = new Map();

  for (const row of rows) {
    const key = String(row.product_id);
    if (!imagesByProduct.has(key)) {
      imagesByProduct.set(key, []);
    }
    imagesByProduct.get(key).push(row);
  }

  return imagesByProduct;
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

    const productIds = rows.map((row) => row.id);
    const [relationsByProduct, imagesByProduct] = await Promise.all([
      fetchRelationsByProduct(productIds),
      fetchImagesByProduct(productIds).catch(() => new Map())
    ]);
    const products = rows.map((row) =>
      mapProductRow(
        row,
        relationsByProduct.get(String(row.id)) ?? [],
        imagesByProduct.get(String(row.id)) ?? []
      )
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
    const targetCode = normalizeKey(canonical?.product_code ?? slug);

    if (!targetSlug) return null;

    const { rows } = await postgres.query(
      `${PRODUCT_SELECT}
         AND (p.slug = $1 OR lower(p.product_code) = $2 OR $1 = ANY(p.aliases))
       ORDER BY p.id ASC
       LIMIT 1`,
      [targetSlug, targetCode]
    );

    if (rows.length > 0) {
      const [relationsByProduct, imagesByProduct] = await Promise.all([
        fetchRelationsByProduct([rows[0].id]),
        fetchImagesByProduct([rows[0].id]).catch(() => new Map())
      ]);
      return mapProductRow(
        rows[0],
        relationsByProduct.get(String(rows[0].id)) ?? [],
        imagesByProduct.get(String(rows[0].id)) ?? []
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

function createHttpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function ensureDatabaseForWrite() {
  if (!postgres.isDatabaseConfigured()) {
    throw createHttpError(503, 'Database belum dikonfigurasi untuk operasi tulis.');
  }
}

async function resolveCategoryId(client, categorySlug) {
  const { rows } = await client.query(
    'SELECT id FROM public.categories WHERE slug = lower(btrim($1)) LIMIT 1',
    [categorySlug]
  );
  if (rows.length === 0) {
    throw createHttpError(400, `Kategori "${categorySlug}" tidak ditemukan.`);
  }
  return rows[0].id;
}

async function resolveMaterialsByCodes(client, codes) {
  const uniqueCodes = [...new Set(codes.map((c) => normalizeKey(c)).filter(Boolean))];
  if (uniqueCodes.length === 0) {
    throw createHttpError(400, 'Pilih minimal 1 bahan yang tersedia.');
  }

  const { rows } = await client.query(
    'SELECT id, code, name FROM public.materials WHERE code = ANY($1::text[]) AND is_active = true',
    [uniqueCodes]
  );

  const byCode = new Map(rows.map((row) => [normalizeKey(row.code), row]));
  const missing = uniqueCodes.filter((code) => !byCode.has(code));
  if (missing.length > 0) {
    throw createHttpError(400, `Bahan tidak ditemukan: ${missing.join(', ')}`);
  }

  return uniqueCodes.map((code) => byCode.get(code));
}

async function findExistingProductRow(client, idOrSlug) {
  const raw = String(idOrSlug ?? '').trim();
  if (!raw) return null;

  const isNumericId = /^\d+$/.test(raw);
  const { rows } = await client.query(
    isNumericId
      ? 'SELECT * FROM public.products WHERE id = $1 LIMIT 1'
      : 'SELECT * FROM public.products WHERE slug = lower(btrim($1)) LIMIT 1',
    [isNumericId ? Number(raw) : raw]
  );
  return rows[0] || null;
}

async function fetchProductByIdWithClient(client, productId) {
  const { rows } = await client.query(
    `${PRODUCT_SELECT.replace(
      /WHERE p\.is_active = true\s+AND c\.is_active = true/,
      'WHERE p.id = $1'
    )} LIMIT 1`,
    [productId]
  );
  if (rows.length === 0) return null;

  const { rows: relRows } = await client.query(PRODUCT_RELATIONS_SELECT, [[productId]]);
  const imagesByProduct = await fetchImagesByProduct([productId], (text, params) =>
    client.query(text, params)
  ).catch(() => new Map());
  return mapProductRow(rows[0], relRows, imagesByProduct.get(String(productId)) ?? []);
}

async function replaceProductMaterialsAndPrices(client, productId, materials, fabricPrices) {
  await client.query('DELETE FROM public.pricing_rules WHERE product_id = $1', [productId]);
  await client.query('DELETE FROM public.product_materials WHERE product_id = $1', [productId]);

  for (let i = 0; i < materials.length; i += 1) {
    const material = materials[i];
    const price = Number(fabricPrices?.[material.code]);
    if (!Number.isFinite(price) || price <= 0) {
      throw createHttpError(
        400,
        `Harga untuk bahan "${material.code}" wajib diisi dan lebih dari 0.`
      );
    }

    await client.query(
      `INSERT INTO public.product_materials (product_id, material_id, is_default)
       VALUES ($1, $2, $3)`,
      [productId, material.id, i === 0]
    );

    await client.query(
      `INSERT INTO public.pricing_rules (
         product_id, material_id, min_quantity, max_quantity,
         min_unit_price, max_unit_price,
         source_type, owner_approved, owner_approved_at, is_active
       )
       VALUES ($1, $2, 1, NULL, $3, $3, 'owner', true, NOW(), true)`,
      [productId, material.id, price]
    );
  }
}

async function upsertPrimaryProductImage(client, productId, imageUrl, altText) {
  const trimmed = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  await client.query(
    'DELETE FROM public.product_images WHERE product_id = $1 AND sort_order = 0',
    [productId]
  );

  if (trimmed) {
    await client.query(
      `INSERT INTO public.product_images (product_id, image_url, alt_text, sort_order, permission_approved)
       VALUES ($1, $2, $3, 0, true)
       ON CONFLICT (product_id, md5(image_url)) DO UPDATE SET
         sort_order = 0,
         alt_text = EXCLUDED.alt_text,
         permission_approved = true`,
      [productId, trimmed, altText]
    );
  }
}

async function replaceGalleryImages(client, productId, galleryUrls, primaryUrl, altText) {
  await client.query(
    'DELETE FROM public.product_images WHERE product_id = $1 AND sort_order > 0',
    [productId]
  );

  const seen = new Set();
  if (typeof primaryUrl === 'string' && primaryUrl.trim()) {
    seen.add(primaryUrl.trim());
  }

  let order = 1;
  for (const rawUrl of galleryUrls || []) {
    const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);

    await client.query(
      `INSERT INTO public.product_images (product_id, image_url, alt_text, sort_order, permission_approved)
       VALUES ($1, $2, $3, $4, true)
       ON CONFLICT (product_id, md5(image_url)) DO UPDATE SET
         sort_order = EXCLUDED.sort_order,
         alt_text = EXCLUDED.alt_text,
         permission_approved = true`,
      [productId, trimmed, `${altText} (${order})`, order]
    );
    order += 1;
  }
}

async function createProduct(payload) {
  ensureDatabaseForWrite();

  const pool = postgres.getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const categoryId = await resolveCategoryId(client, payload.category);
    const materials = await resolveMaterialsByCodes(client, payload.compatible_fabrics);

    let inserted;
    try {
      const { rows } = await client.query(
        `INSERT INTO public.products (
           category_id, name, slug, description, is_active,
           min_order, is_featured, supports_long_sleeve, long_sleeve_surcharge,
           supports_zipper, estimated_days_min, estimated_days_max,
           default_print_method, highlights, aliases,
           product_code, model, drive_file_id
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb, $15::text[], $16, $17, $18)
         RETURNING id`,
        [
          categoryId,
          payload.name,
          payload.slug,
          payload.description ?? '',
          payload.is_active !== false,
          payload.min_order ?? 12,
          Boolean(payload.is_featured),
          Boolean(payload.supports_long_sleeve),
          payload.long_sleeve_surcharge ?? 0,
          Boolean(payload.supports_zipper),
          payload.estimated_days_min ?? 7,
          payload.estimated_days_max ?? 14,
          payload.default_print_method ?? 'polos',
          JSON.stringify(payload.highlights ?? []),
          payload.aliases ?? [],
          payload.product_code ?? null,
          payload.model ?? null,
          payload.drive_file_id ?? null
        ]
      );
      inserted = rows[0];
    } catch (error) {
      if (error?.code === '23505') {
        throw createHttpError(409, `Slug "${payload.slug}" sudah digunakan produk lain.`);
      }
      throw error;
    }

    await replaceProductMaterialsAndPrices(client, inserted.id, materials, payload.fabric_prices);

    if (payload.image_url && String(payload.image_url).trim()) {
      await upsertPrimaryProductImage(client, inserted.id, payload.image_url, payload.name);
    }

    if (Array.isArray(payload.gallery) && payload.gallery.length > 0) {
      await replaceGalleryImages(
        client,
        inserted.id,
        payload.gallery,
        payload.image_url,
        payload.name
      );
    }

    const created = await fetchProductByIdWithClient(client, inserted.id);
    await client.query('COMMIT');
    return created;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function updateProduct(idOrSlug, payload) {
  ensureDatabaseForWrite();

  const pool = postgres.getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await findExistingProductRow(client, idOrSlug);
    if (!existing) {
      await client.query('ROLLBACK').catch(() => {});
      return null;
    }

    const nextDaysMin = payload.estimated_days_min ?? existing.estimated_days_min;
    const nextDaysMax = payload.estimated_days_max ?? existing.estimated_days_max;
    if (nextDaysMax < nextDaysMin) {
      throw createHttpError(400, 'Lama pengerjaan maksimum harus >= minimum.');
    }

    const setClauses = [];
    const values = [];
    const pushField = (column, value, cast = '') => {
      values.push(value);
      setClauses.push(`${column} = $${values.length}${cast}`);
    };

    if (payload.category !== undefined) {
      const categoryId = await resolveCategoryId(client, payload.category);
      pushField('category_id', categoryId);
    }
    if (payload.name !== undefined) pushField('name', payload.name);
    if (payload.slug !== undefined) pushField('slug', payload.slug);
    if (payload.description !== undefined) pushField('description', payload.description ?? '');
    if (payload.is_active !== undefined) pushField('is_active', Boolean(payload.is_active));
    if (payload.min_order !== undefined) pushField('min_order', payload.min_order);
    if (payload.is_featured !== undefined) pushField('is_featured', Boolean(payload.is_featured));
    if (payload.supports_long_sleeve !== undefined) {
      pushField('supports_long_sleeve', Boolean(payload.supports_long_sleeve));
    }
    if (payload.long_sleeve_surcharge !== undefined) {
      pushField('long_sleeve_surcharge', payload.long_sleeve_surcharge);
    }
    if (payload.supports_zipper !== undefined) {
      pushField('supports_zipper', Boolean(payload.supports_zipper));
    }
    if (payload.estimated_days_min !== undefined) {
      pushField('estimated_days_min', payload.estimated_days_min);
    }
    if (payload.estimated_days_max !== undefined) {
      pushField('estimated_days_max', payload.estimated_days_max);
    }
    if (payload.default_print_method !== undefined) {
      pushField('default_print_method', payload.default_print_method);
    }
    if (payload.highlights !== undefined) {
      pushField('highlights', JSON.stringify(payload.highlights), '::jsonb');
    }
    if (payload.aliases !== undefined) {
      pushField('aliases', payload.aliases, '::text[]');
    }
    if (payload.product_code !== undefined) {
      pushField('product_code', payload.product_code ?? null);
    }
    if (payload.model !== undefined) pushField('model', payload.model ?? null);
    if (payload.drive_file_id !== undefined) {
      pushField('drive_file_id', payload.drive_file_id ?? null);
    }

    if (setClauses.length > 0) {
      values.push(existing.id);
      try {
        await client.query(
          `UPDATE public.products SET ${setClauses.join(', ')} WHERE id = $${values.length}`,
          values
        );
      } catch (error) {
        if (error?.code === '23505') {
          throw createHttpError(409, `Slug "${payload.slug}" sudah digunakan produk lain.`);
        }
        throw error;
      }
    }

    if (payload.compatible_fabrics !== undefined) {
      if (!payload.fabric_prices) {
        throw createHttpError(400, 'fabric_prices wajib dikirim saat mengubah compatible_fabrics.');
      }
      const materials = await resolveMaterialsByCodes(client, payload.compatible_fabrics);
      await replaceProductMaterialsAndPrices(client, existing.id, materials, payload.fabric_prices);
    } else if (payload.fabric_prices !== undefined) {
      const codes = Object.keys(payload.fabric_prices);
      if (codes.length > 0) {
        const materials = await resolveMaterialsByCodes(client, codes);
        for (const material of materials) {
          const price = Number(payload.fabric_prices[material.code]);
          if (!Number.isFinite(price) || price <= 0) {
            throw createHttpError(400, `Harga untuk bahan "${material.code}" harus lebih dari 0.`);
          }
          await client.query(
            `UPDATE public.pricing_rules
                SET min_unit_price = $3, max_unit_price = $3
              WHERE product_id = $1 AND material_id = $2 AND is_active = true`,
            [existing.id, material.id, price]
          );
        }
      }
    }

    if (payload.image_url !== undefined) {
      await upsertPrimaryProductImage(
        client,
        existing.id,
        payload.image_url,
        payload.name ?? existing.name
      );
    }

    if (payload.gallery !== undefined) {
      let currentPrimary = payload.image_url;
      if (currentPrimary === undefined) {
        const { rows: primaryRows } = await client.query(
          'SELECT image_url FROM public.product_images WHERE product_id = $1 AND sort_order = 0 LIMIT 1',
          [existing.id]
        );
        currentPrimary = primaryRows[0]?.image_url ?? '';
      }
      await replaceGalleryImages(
        client,
        existing.id,
        payload.gallery,
        currentPrimary,
        payload.name ?? existing.name
      );
    }

    const updated = await fetchProductByIdWithClient(client, existing.id);
    await client.query('COMMIT');
    return updated;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function deleteProduct(idOrSlug) {
  ensureDatabaseForWrite();

  const pool = postgres.getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const existing = await findExistingProductRow(client, idOrSlug);
    if (!existing) {
      await client.query('ROLLBACK').catch(() => {});
      return null;
    }

    const { rows } = await client.query(
      'DELETE FROM public.products WHERE id = $1 RETURNING id, slug, name',
      [existing.id]
    );

    await client.query('COMMIT');
    return rows[0] ? { id: Number(rows[0].id), slug: rows[0].slug, name: rows[0].name } : null;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  getProducts,
  getProductBySlug,
  getFabrics,
  getFabricByCode,
  getPricingTiers,
  createProduct,
  updateProduct,
  deleteProduct
};

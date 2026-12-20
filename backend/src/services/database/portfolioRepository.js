const postgres = require('./postgres');

function createHttpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function ensureDatabase() {
  if (!postgres.isDatabaseConfigured()) {
    throw createHttpError(503, 'Database belum dikonfigurasi untuk portofolio.');
  }
}

function toIso(value) {
  return value instanceof Date ? value.toISOString() : value;
}

function mapPortfolioRow(row) {
  return {
    id: Number(row.id),
    title: row.title,
    slug: row.slug,
    category: row.category,
    client_name: row.client_name ?? '',
    description: row.description ?? '',
    quantity_pcs:
      row.quantity_pcs === null || row.quantity_pcs === undefined
        ? null
        : Number(row.quantity_pcs),
    material_name: row.material_name ?? '',
    image_url: row.image_url ?? '',
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order ?? 0),
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at)
  };
}

function parseNumericId(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function listPortfolioItems({ includeDrafts = false, category } = {}) {
  ensureDatabase();

  const conditions = [];
  const params = [];

  if (!includeDrafts) {
    conditions.push('is_published = true');
  }

  const normalizedCategory = String(category ?? '').trim();
  if (normalizedCategory) {
    params.push(normalizedCategory);
    conditions.push(`lower(category) = lower($${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await postgres.query(
    `SELECT * FROM public.portfolio_items
     ${where}
     ORDER BY sort_order ASC, created_at DESC, id DESC`,
    params
  );
  return rows.map(mapPortfolioRow);
}

async function getPortfolioItemById(id) {
  ensureDatabase();
  const numericId = parseNumericId(id);
  if (!numericId) return null;

  const { rows } = await postgres.query(
    'SELECT * FROM public.portfolio_items WHERE id = $1 LIMIT 1',
    [numericId]
  );
  return rows[0] ? mapPortfolioRow(rows[0]) : null;
}

async function createPortfolioItem(payload) {
  ensureDatabase();

  try {
    const { rows } = await postgres.query(
      `INSERT INTO public.portfolio_items (
         title, slug, category, client_name, description,
         quantity_pcs, material_name, image_url, is_published, sort_order
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        payload.title,
        payload.slug,
        payload.category,
        payload.client_name ?? null,
        payload.description ?? null,
        payload.quantity_pcs ?? null,
        payload.material_name ?? null,
        payload.image_url ?? '',
        payload.is_published ?? true,
        payload.sort_order ?? 0
      ]
    );
    return mapPortfolioRow(rows[0]);
  } catch (error) {
    if (error?.code === '23505') {
      throw createHttpError(
        409,
        `Slug portofolio "${payload.slug}" sudah digunakan.`
      );
    }
    throw error;
  }
}

async function updatePortfolioItem(id, payload) {
  ensureDatabase();
  const numericId = parseNumericId(id);
  if (!numericId) return null;

  const setClauses = [];
  const values = [];
  const pushField = (column, value) => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}`);
  };

  const directFields = [
    'title',
    'slug',
    'category',
    'is_published',
    'sort_order'
  ];
  for (const field of directFields) {
    if (payload[field] !== undefined) pushField(field, payload[field]);
  }

  if (payload.client_name !== undefined) {
    pushField('client_name', payload.client_name ?? null);
  }
  if (payload.description !== undefined) {
    pushField('description', payload.description ?? null);
  }
  if (payload.quantity_pcs !== undefined) {
    pushField('quantity_pcs', payload.quantity_pcs ?? null);
  }
  if (payload.material_name !== undefined) {
    pushField('material_name', payload.material_name ?? null);
  }
  if (payload.image_url !== undefined) {
    pushField('image_url', payload.image_url ?? '');
  }

  if (setClauses.length === 0) {
    return getPortfolioItemById(numericId);
  }

  values.push(numericId);
  setClauses.push('updated_at = now()');

  try {
    const { rows } = await postgres.query(
      `UPDATE public.portfolio_items
          SET ${setClauses.join(', ')}
        WHERE id = $${values.length}
        RETURNING *`,
      values
    );
    return rows[0] ? mapPortfolioRow(rows[0]) : null;
  } catch (error) {
    if (error?.code === '23505') {
      throw createHttpError(
        409,
        `Slug portofolio "${payload.slug ?? ''}" sudah digunakan.`
      );
    }
    throw error;
  }
}

async function deletePortfolioItem(id) {
  ensureDatabase();
  const numericId = parseNumericId(id);
  if (!numericId) return null;

  const { rows } = await postgres.query(
    `DELETE FROM public.portfolio_items
      WHERE id = $1
      RETURNING id, title, slug`,
    [numericId]
  );
  return rows[0]
    ? {
        id: Number(rows[0].id),
        title: rows[0].title,
        slug: rows[0].slug
      }
    : null;
}

module.exports = {
  mapPortfolioRow,
  listPortfolioItems,
  getPortfolioItemById,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem
};

const postgres = require('./postgres');

function createHttpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function ensureDatabase() {
  if (!postgres.isDatabaseConfigured()) {
    throw createHttpError(503, 'Database belum dikonfigurasi untuk catatan pesanan.');
  }
}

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

function mapOrderRow(row) {
  return {
    id: Number(row.id),
    order_code: row.order_code,
    customer_name: row.customer_name,
    organization_name: row.organization_name ?? '',
    phone: row.phone,
    product_slug: row.product_slug,
    product_name: row.product_name,
    fabric_code: row.fabric_code,
    fabric_name: row.fabric_name,
    qty: Number(row.qty),
    sizes: row.sizes ?? '',
    note: row.note ?? '',
    total: Number(row.total ?? 0),
    dp: Number(row.dp ?? 0),
    quote_source: row.quote_source ?? 'server',
    formatted_message: row.formatted_message ?? '',
    status: row.status,
    history: asArray(row.history),
    created_at: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updated_at: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at
  };
}

function buildLookupQuery(idOrCode) {
  const raw = String(idOrCode ?? '').trim();
  const isNumericId = /^\d+$/.test(raw);
  return {
    sql: isNumericId
      ? 'SELECT * FROM public.order_notes WHERE id = $1 LIMIT 1'
      : 'SELECT * FROM public.order_notes WHERE upper(order_code) = upper(btrim($1)) LIMIT 1',
    params: [isNumericId ? Number(raw) : raw]
  };
}

async function generateOrderCode() {
  const { rows } = await postgres.query(
    `SELECT COALESCE(MAX(id), 0)::int + 1 AS next_num FROM public.order_notes`
  );
  const nextNum = Number(rows[0]?.next_num || 1);
  return `KEN-${String(nextNum).padStart(4, '0')}`;
}

async function listOrders({ status, q } = {}) {
  ensureDatabase();

  const conditions = [];
  const params = [];

  if (status && status !== 'semua') {
    params.push(String(status).trim().toLowerCase());
    conditions.push(`status = $${params.length}`);
  }

  if (q && String(q).trim()) {
    params.push(`%${String(q).trim().toLowerCase()}%`);
    const idx = params.length;
    conditions.push(
      `(lower(order_code) LIKE $${idx} OR lower(customer_name) LIKE $${idx} OR lower(organization_name) LIKE $${idx} OR lower(product_name) LIKE $${idx} OR lower(phone) LIKE $${idx})`
    );
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await postgres.query(
    `SELECT * FROM public.order_notes ${where} ORDER BY created_at DESC, id DESC`,
    params
  );
  return rows.map(mapOrderRow);
}

async function getOrderByIdOrCode(idOrCode) {
  ensureDatabase();
  const { sql, params } = buildLookupQuery(idOrCode);
  const { rows } = await postgres.query(sql, params);
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

async function createOrder(payload) {
  ensureDatabase();

  const status = payload.status || 'menunggu';
  const nowIso = new Date().toISOString();
  const orderCode = payload.order_code ? payload.order_code.trim().toUpperCase() : await generateOrderCode();
  const history = [{ status, at: nowIso }];

  try {
    const { rows } = await postgres.query(
      `INSERT INTO public.order_notes (
         order_code, customer_name, organization_name, phone,
         product_slug, product_name, fabric_code, fabric_name,
         qty, sizes, note, total, dp, quote_source, formatted_message,
         status, history
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17::jsonb)
       RETURNING *`,
      [
        orderCode,
        payload.customer_name,
        payload.organization_name ?? '',
        payload.phone,
        payload.product_slug,
        payload.product_name,
        payload.fabric_code,
        payload.fabric_name,
        payload.qty,
        payload.sizes ?? '',
        payload.note ?? '',
        payload.total ?? 0,
        payload.dp ?? 0,
        payload.quote_source ?? 'server',
        payload.formatted_message ?? '',
        status,
        JSON.stringify(history)
      ]
    );
    return mapOrderRow(rows[0]);
  } catch (error) {
    if (error?.code === '23505') {
      throw createHttpError(409, `Kode pesanan "${orderCode}" sudah digunakan.`);
    }
    throw error;
  }
}

async function updateOrder(idOrCode, payload) {
  ensureDatabase();

  const lookup = buildLookupQuery(idOrCode);
  const { rows: existingRows } = await postgres.query(lookup.sql, lookup.params);
  if (existingRows.length === 0) return null;

  const existing = existingRows[0];
  const setClauses = [];
  const values = [];
  const pushField = (column, value, cast = '') => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}${cast}`);
  };

  if (payload.customer_name !== undefined) pushField('customer_name', payload.customer_name);
  if (payload.organization_name !== undefined) pushField('organization_name', payload.organization_name ?? '');
  if (payload.phone !== undefined) pushField('phone', payload.phone);
  if (payload.product_slug !== undefined) pushField('product_slug', payload.product_slug);
  if (payload.product_name !== undefined) pushField('product_name', payload.product_name);
  if (payload.fabric_code !== undefined) pushField('fabric_code', payload.fabric_code);
  if (payload.fabric_name !== undefined) pushField('fabric_name', payload.fabric_name);
  if (payload.qty !== undefined) pushField('qty', payload.qty);
  if (payload.sizes !== undefined) pushField('sizes', payload.sizes ?? '');
  if (payload.note !== undefined) pushField('note', payload.note ?? '');
  if (payload.total !== undefined) pushField('total', payload.total);
  if (payload.dp !== undefined) pushField('dp', payload.dp);
  if (payload.quote_source !== undefined) pushField('quote_source', payload.quote_source);
  if (payload.formatted_message !== undefined) pushField('formatted_message', payload.formatted_message ?? '');

  if (payload.status !== undefined && payload.status !== existing.status) {
    const nextHistory = [
      ...asArray(existing.history),
      { status: payload.status, at: new Date().toISOString() }
    ];
    pushField('status', payload.status);
    pushField('history', JSON.stringify(nextHistory), '::jsonb');
  }

  if (setClauses.length === 0) {
    return mapOrderRow(existing);
  }

  values.push(existing.id);
  const { rows } = await postgres.query(
    `UPDATE public.order_notes SET ${setClauses.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values
  );
  return rows[0] ? mapOrderRow(rows[0]) : null;
}

async function deleteOrder(idOrCode) {
  ensureDatabase();

  const lookup = buildLookupQuery(idOrCode);
  const { rows: existingRows } = await postgres.query(lookup.sql, lookup.params);
  if (existingRows.length === 0) return null;

  const { rows } = await postgres.query(
    'DELETE FROM public.order_notes WHERE id = $1 RETURNING id, order_code, customer_name',
    [existingRows[0].id]
  );
  return rows[0]
    ? {
        id: Number(rows[0].id),
        order_code: rows[0].order_code,
        customer_name: rows[0].customer_name
      }
    : null;
}

module.exports = {
  listOrders,
  getOrderByIdOrCode,
  createOrder,
  updateOrder,
  deleteOrder
};

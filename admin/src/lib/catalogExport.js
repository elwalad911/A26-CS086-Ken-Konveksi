/* Mengubah draft produk admin menjadi objek sesuai format
   backend/src/data/catalog.js (array PRODUCTS), agar tim backend
   tinggal menempel lalu menjalankan `npm test`. */

function normalizeDraft(d) {
  return {
    ...(d || {}),
    aliases: Array.isArray(d?.aliases) ? d.aliases : [],
    compatible_fabrics: Array.isArray(d?.compatible_fabrics) ? d.compatible_fabrics : [],
    fabric_prices: d?.fabric_prices && typeof d.fabric_prices === 'object' ? d.fabric_prices : {},
    highlights: Array.isArray(d?.highlights) ? d.highlights : [],
  }
}

export function draftToCatalogEntry(d) {
  const draft = normalizeDraft(d)
  const entry = {
    slug: draft.slug,
    name: draft.name,
    category: draft.category,
    description: draft.description,
    // Sengaja kosong: foto utama draft hanya tersimpan lokal (data URL) dan belum diunggah.
    image_url: '',
    is_featured: Boolean(draft.is_featured),
    aliases: draft.aliases,
    compatibleFabrics: draft.compatible_fabrics,
    fabricPrices: Object.fromEntries(draft.compatible_fabrics.map((c) => [c, Number(draft.fabric_prices[c] || 0)])),
    defaultPrintMethod: draft.default_print_method,
    supportsLongSleeve: Boolean(draft.supports_long_sleeve),
    ...(draft.supports_long_sleeve ? { longSleeveSurcharge: Number(draft.long_sleeve_surcharge || 0) } : {}),
    supportsZipper: Boolean(draft.supports_zipper),
    estimatedDaysMin: Number(draft.estimated_days_min),
    estimatedDaysMax: Number(draft.estimated_days_max),
    min_order: Number(draft.min_order),
    highlights: draft.highlights,
  }
  return entry
}

const escapeString = (value) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

// Format mirip gaya kode backend (kutip tunggal, tanpa kutip pada key sederhana).
export function toJsLiteral(value, indent = 2, level = 1) {
  const pad = ' '.repeat(indent * level)
  const padEnd = ' '.repeat(indent * (level - 1))
  const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${escapeString(k)}'`)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    if (value.every((v) => typeof v !== 'object')) return `[${value.map((v) => toJsLiteral(v)).join(', ')}]`
    return `[\n${value.map((v) => pad + toJsLiteral(v, indent, level + 1)).join(',\n')}\n${padEnd}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
    if (!entries.length) return '{}'
    return `{\n${entries.map(([k, v]) => `${pad}${key(k)}: ${toJsLiteral(v, indent, level + 1)}`).join(',\n')}\n${padEnd}}`
  }
  if (typeof value === 'string') return `'${escapeString(value)}'`
  return String(value)
}

export const IMAGE_URL_NOTE =
  '// image_url sengaja dikosongkan: unggah foto produk ke storage, lalu isi URL publiknya di backend.'

// Output siap tempel untuk array PRODUCTS (termasuk catatan image_url).
export function draftToCatalogSnippet(d) {
  return `${toJsLiteral(draftToCatalogEntry(d))},\n${IMAGE_URL_NOTE}`
}

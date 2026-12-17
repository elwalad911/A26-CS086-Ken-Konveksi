/* Mengubah draft produk admin menjadi objek sesuai format
   backend/src/data/catalog.js (array PRODUCTS), agar tim backend
   tinggal menempel lalu menjalankan `npm test`. */
export function draftToCatalogEntry(d) {
  const entry = {
    slug: d.slug,
    name: d.name,
    category: d.category,
    description: d.description,
    image_url: '',
    is_featured: Boolean(d.is_featured),
    aliases: [],
    compatibleFabrics: d.compatible_fabrics,
    fabricPrices: Object.fromEntries(d.compatible_fabrics.map((c) => [c, Number(d.fabric_prices[c] || 0)])),
    defaultPrintMethod: d.default_print_method,
    supportsLongSleeve: Boolean(d.supports_long_sleeve),
    ...(d.supports_long_sleeve ? { longSleeveSurcharge: Number(d.long_sleeve_surcharge || 0) } : {}),
    supportsZipper: Boolean(d.supports_zipper),
    estimatedDaysMin: Number(d.estimated_days_min),
    estimatedDaysMax: Number(d.estimated_days_max),
    min_order: Number(d.min_order),
    highlights: d.highlights,
  }
  return entry
}

// Format mirip gaya kode backend (kutip tunggal, tanpa kutip pada key sederhana).
export function toJsLiteral(value, indent = 2, level = 1) {
  const pad = ' '.repeat(indent * level)
  const padEnd = ' '.repeat(indent * (level - 1))
  const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`)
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
  if (typeof value === 'string') return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  return String(value)
}

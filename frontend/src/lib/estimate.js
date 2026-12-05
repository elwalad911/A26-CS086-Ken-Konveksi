import { OWNER } from '../data'
import {
  getFallbackDiscountTier,
  PRINT_METHODS,
} from '../data/fallbackCatalog'

export const rupiah = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID')
export const juta = (n) =>
  'Rp ' + (n / 1e6).toFixed(2).replace('.', ',') + ' jt'

export function priceLabel(product) {
  if (!product?.price) return 'Hubungi konveksi /pcs'
  const [low, high] = product.price
  const inThousands = (value) => Math.round(value / 1000)
  if (low === high) return `Rp ${inThousands(low)} rb /pcs`
  return `Rp ${inThousands(low)}-${inThousands(high)} rb /pcs`
}

export function waLink(text) {
  return `https://wa.me/${OWNER.whatsapp}?text=${encodeURIComponent(text)}`
}

export const jutaRange = (low, high) =>
  'Rp ' +
  (low / 1e6).toFixed(2).replace('.', ',') +
  ' - ' +
  (high / 1e6).toFixed(2).replace('.', ',') +
  ' jt'

// "A - B", atau cukup "A" kalau keduanya sama (produk dengan harga tetap).
export const span = (a, b, fmt = rupiah) =>
  a === b ? fmt(a) : `${fmt(a)} - ${fmt(b)}`

/**
 * Hitungan lokal untuk mode darurat ketika POST /orders/estimate tidak bisa
 * dihubungi. Rumus, tier diskon, dan tambahan hari mengikuti pricingService
 * backend; UI wajib menandai hasil ini sebagai estimasi offline.
 */
export function fallbackQuote(product, fabricCode, quantity) {
  const qty = Number(quantity) || 0
  const unitBasePrice =
    product?.fabric_prices?.[fabricCode] ??
    product?.base_price ??
    0
  const tier = getFallbackDiscountTier(qty)
  const subtotalBase = unitBasePrice * qty
  const discountAmount = Math.round(
    (subtotalBase * tier.discountPercent) / 100,
  )
  const printSpec =
    PRINT_METHODS[product?.default_print_method] ?? PRINT_METHODS.polos
  const printCostPerUnit = printSpec.pricePerUnit
  const printTotal = printCostPerUnit * qty
  const totalPrice = subtotalBase - discountAmount + printTotal
  const averageUnitPrice = qty > 0 ? Math.round(totalPrice / qty) : 0
  const dpPercent = 50
  const dpAmount = Math.round((totalPrice * dpPercent) / 100)
  const extraDays = qty >= 150 ? 4 : qty >= 80 ? 2 : 0
  const moq = product?.min_order ?? 12
  const warnings = []

  if (qty < moq) {
    warnings.push(
      `Minimal order (MOQ) untuk ${product?.name ?? 'produk ini'} adalah ${moq} pcs. Pesanan di bawah MOQ dapat dikenakan biaya setup.`,
    )
  }

  return {
    productId: product?.slug ?? '',
    productName: product?.name ?? '',
    fabricId: fabricCode,
    fabricName:
      product?.materials?.find((material) => material.code === fabricCode)
        ?.name ?? fabricCode,
    printMethodId: printSpec.id,
    printMethodName: printSpec.name,
    quantity: qty,
    moq,
    meetsMoq: qty >= moq,
    unitBasePrice,
    subtotalBase,
    discountPercent: tier.discountPercent,
    discountLabel: tier.label,
    discountAmount,
    printCostPerUnit,
    printTotal,
    totalPrice,
    averageUnitPrice,
    dpPercent,
    dpAmount,
    remainingAmount: totalPrice - dpAmount,
    estimatedDaysMin: (product?.estimated_days_min ?? 7) + extraDays,
    estimatedDaysMax: (product?.estimated_days_max ?? 14) + extraDays,
    warnings,
    offline: true,
  }
}

export function buildFallbackMessage({
  customerName,
  organizationName,
  product,
  fabricName,
  quantity,
  notes,
  quote,
}) {
  const days = `${quote.estimatedDaysMin}-${quote.estimatedDaysMax} hari kerja`
  return [
    'Halo KEN KONVEKSI, saya ingin berkonsultasi & mengajukan estimasi pesanan kustom dari Web Katalog:',
    '',
    `*Nama Pemesan:* ${customerName || 'Calon Pelanggan'}`,
    `*Instansi/Brand:* ${organizationName || '-'}`,
    `*Kategori Produk:* ${product?.name ?? '-'}`,
    `*Pilihan Bahan:* ${fabricName || '-'}`,
    `*Jumlah Pesanan:* ${quantity} pcs`,
    `*Detail Tambahan:* ${notes || 'Tidak ada catatan tambahan'}`,
    '',
    `*Estimasi Total:* ${rupiah(quote.totalPrice)}`,
    `*Estimasi DP (50%):* ${rupiah(quote.dpAmount)}`,
    `*Diskon Volume:* ${quote.discountPercent}% (${rupiah(quote.discountAmount)})`,
    `*Estimasi Pengerjaan:* ${days}`,
    '*(Catatan: harga final menunggu konfirmasi desain & detail produksi dari tim KEN KONVEKSI)*',
    '',
    'Mohon informasi ketersediaan jadwal produksinya. Terima kasih!',
  ].join('\n')
}

// Contoh ringkas untuk kartu Highlights (bukan penawaran).
export function sampleQuote(product, quantity = 50) {
  const fabricCode = product?.compatible_fabrics?.[0]
  return fallbackQuote(product, fabricCode, quantity)
}

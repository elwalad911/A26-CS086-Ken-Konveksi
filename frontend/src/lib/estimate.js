import { OWNER } from '../data'
import {
  EMBROIDERY_PRICING,
  MATERIAL_PROVIDER_LABELS,
  PRICING_STATUS_LABELS,
  PRINT_METHODS,
  SERVICE_TYPE_LABELS,
  getFallbackDiscountTier,
} from '../data/fallbackCatalog'

export const rupiah = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID')
export const juta = (n) =>
  'Rp ' + (n / 1e6).toFixed(2).replace('.', ',') + ' jt'

export function priceLabel(product) {
  if (!product?.price) return 'Hubungi konveksi /pcs'
  const [low, high] = product.price
  const inThousands = (value) => Math.round(value / 1000)
  if (low === high) return `Rp ${inThousands(low)} rb /pcs`
  return `Rp ${inThousands(low)}–${inThousands(high)} rb /pcs`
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

// "A - B", atau cukup "A" kalau keduanya sama (harga tetap).
export const span = (a, b, fmt = rupiah) =>
  a === b ? fmt(a) : `${fmt(a)} – ${fmt(b)}`

function pickPricingRule(options, requestedService, requestedProvider) {
  if (!Array.isArray(options) || options.length === 0) return null

  const exact = options.find(
    (rule) =>
      (!requestedService || rule.service_type === requestedService) &&
      (!requestedProvider || rule.material_provider === requestedProvider),
  )
  if (exact) return exact

  if (requestedService) {
    const byService = options.find(
      (rule) => rule.service_type === requestedService,
    )
    if (byService) return byService
  }

  if (requestedProvider) {
    const byProvider = options.find(
      (rule) => rule.material_provider === requestedProvider,
    )
    if (byProvider) return byProvider
  }

  return options[0]
}

function calculateEmbroidery(quantity, options = {}) {
  const designCount = Math.max(
    0,
    Math.trunc(Number(options.embroideryDesignCount ?? 0)) || 0,
  )
  const enabled = Boolean(options.useEmbroidery) || designCount > 0
  const freeFile = quantity >= EMBROIDERY_PRICING.freeFileThreshold

  if (!enabled) {
    return {
      enabled: false,
      designCount: 0,
      servicePricePerPcs: EMBROIDERY_PRICING.servicePricePerPcs,
      serviceTotal: 0,
      filePricePerDesign: 0,
      fileTotal: 0,
      total: 0,
      freeFile,
    }
  }

  const resolvedDesignCount = Math.max(1, designCount)
  const filePricePerDesign = freeFile
    ? 0
    : EMBROIDERY_PRICING.filePricePerDesignUnder100
  const serviceTotal = quantity * EMBROIDERY_PRICING.servicePricePerPcs
  const fileTotal = resolvedDesignCount * filePricePerDesign

  return {
    enabled: true,
    designCount: resolvedDesignCount,
    servicePricePerPcs: EMBROIDERY_PRICING.servicePricePerPcs,
    serviceTotal,
    filePricePerDesign,
    fileTotal,
    total: serviceTotal + fileTotal,
    freeFile,
  }
}

/**
 * Hitungan lokal untuk mode darurat ketika POST /orders/estimate tidak bisa
 * dihubungi. Aturan mengikuti dataset DS dan pricingService backend:
 * - MOQ 12 pcs per warna untuk produksi/ongkos proses; stok bebas mulai 1 pcs.
 * - Tarif berupa rentang min–maks; kedua batas dihitung terpisah.
 * - Bordir Rp15.000/pcs + file Rp35.000/desain untuk 1–100 pcs,
 *   biaya file gratis mulai 101 pcs.
 * - Tanpa diskon volume pada dataset DS.
 * UI wajib menandai hasil ini sebagai estimasi offline.
 */
export function fallbackQuote(product, fabricCode, quantity, options = {}) {
  const qty = Number(quantity) || 0
  const colorCount = Math.max(
    1,
    Math.trunc(Number(options.colorCount ?? 1)) || 1,
  )
  const pricingOptions = Array.isArray(product?.pricing_options)
    ? product.pricing_options
    : []
  const rule = pickPricingRule(
    pricingOptions,
    options.serviceType,
    options.materialProvider,
  )

  const fallbackPrice = Number(
    product?.fabric_prices?.[fabricCode] ?? product?.base_price ?? 0,
  )
  const unitBasePriceMin = rule
    ? Math.max(0, Number(rule.min_unit_price) || 0)
    : Math.max(0, fallbackPrice)
  const unitBasePriceMax = rule
    ? Math.max(unitBasePriceMin, Number(rule.max_unit_price) || 0)
    : unitBasePriceMin
  const unitBasePrice = unitBasePriceMax

  const serviceType = rule?.service_type ?? options.serviceType ?? 'produksi'
  const materialProvider =
    rule?.material_provider ?? options.materialProvider ?? 'tidak_tercatat'
  const isStock = serviceType === 'stok'
  const minQuantity = Number(rule?.min_quantity ?? product?.min_order ?? 12)
  const maxQuantity =
    rule?.max_quantity === null || rule?.max_quantity === undefined
      ? null
      : Number(rule.max_quantity)

  const minimumPerColor = isStock ? 1 : minQuantity
  const quantityPerColor = colorCount > 0 ? qty / colorCount : qty
  const meetsTotalMinimum = qty >= minQuantity
  const meetsPerColorMinimum = isStock || quantityPerColor >= minimumPerColor
  const meetsMoq = isStock ? qty >= 1 : meetsTotalMinimum && meetsPerColorMinimum

  const tier = getFallbackDiscountTier(qty)
  const discountPercent = tier.discountPercent ?? 0
  const subtotalBaseMin = unitBasePriceMin * qty
  const subtotalBaseMax = unitBasePriceMax * qty
  const subtotalBase = subtotalBaseMax
  const discountAmountMin = Math.round((subtotalBaseMin * discountPercent) / 100)
  const discountAmountMax = Math.round((subtotalBaseMax * discountPercent) / 100)

  const embroidery = calculateEmbroidery(qty, options)

  const totalPriceMin = subtotalBaseMin - discountAmountMin + embroidery.total
  const totalPriceMax = subtotalBaseMax - discountAmountMax + embroidery.total
  const totalPrice = totalPriceMax
  const averageUnitPriceMin = qty > 0 ? Math.round(totalPriceMin / qty) : 0
  const averageUnitPrice = qty > 0 ? Math.round(totalPrice / qty) : 0
  const dpPercent = 50
  const dpAmountMin = Math.round((totalPriceMin * dpPercent) / 100)
  const dpAmount = Math.round((totalPrice * dpPercent) / 100)
  const remainingAmountMin = totalPriceMin - dpAmountMin
  const remainingAmount = totalPrice - dpAmount

  const pricingStatus = rule?.status_rule ?? product?.pricing_status ?? 'terkunci'
  const pricingStatusLabel =
    rule?.status_label ??
    PRICING_STATUS_LABELS[pricingStatus] ??
    pricingStatus
  const requiresConfirmation =
    rule?.requires_confirmation ?? pricingStatus !== 'terkunci'
  const warnings = []

  if (!meetsMoq) {
    if (!meetsTotalMinimum) {
      warnings.push(
        `Minimal order (MOQ) untuk ${product?.name ?? 'produk ini'} adalah ${minQuantity} pcs. Pesanan di bawah MOQ dapat dikenakan penyesuaian harga konfirmasi admin.`,
      )
    }
    if (!meetsPerColorMinimum) {
      const perColorText = Number.isInteger(quantityPerColor)
        ? quantityPerColor
        : quantityPerColor.toFixed(2)
      warnings.push(
        `MOQ produksi ${product?.name ?? 'produk ini'} adalah ${minimumPerColor} pcs per warna. Saat ini hanya ${perColorText} pcs per warna dari ${colorCount} warna. Ukuran boleh dicampur dalam satu warna.`,
      )
    }
  }

  if (requiresConfirmation && rule?.notes) {
    warnings.push(`${pricingStatusLabel}: ${rule.notes}`)
  }

  if (maxQuantity !== null && qty > maxQuantity) {
    warnings.push(
      `Jumlah pesanan melebihi cakupan aturan harga ${rule?.rule_code ?? ''} (maksimal ${maxQuantity} pcs). Konfirmasi ulang tarif ke admin.`,
    )
  }

  const printMethodId = embroidery.enabled ? 'bordir-standar' : 'polos'
  const printSpec = PRINT_METHODS[printMethodId] ?? PRINT_METHODS.polos

  return {
    productId: product?.slug ?? '',
    productCode: product?.product_code ?? null,
    productName: product?.name ?? '',
    category: product?.category ?? '',
    model: product?.model ?? '',
    fabricId: fabricCode,
    fabricName:
      product?.materials?.find((material) => material.code === fabricCode)
        ?.name ?? fabricCode,
    serviceType,
    serviceTypeLabel: SERVICE_TYPE_LABELS[serviceType] ?? serviceType,
    materialProvider,
    materialProviderLabel:
      MATERIAL_PROVIDER_LABELS[materialProvider] ?? materialProvider,
    pricingRuleCode: rule?.rule_code ?? null,
    pricingStatus,
    pricingStatusLabel,
    pricingNote: rule?.notes ?? '',
    requiresConfirmation,
    printMethodId,
    printMethodName: printSpec.name,
    quantity: qty,
    colorCount,
    quantityPerColor,
    moq: minQuantity,
    minQuantity,
    maxQuantity,
    meetsMoq,
    unitBasePrice,
    unitBasePriceMin,
    unitBasePriceMax,
    subtotalBase,
    subtotalBaseMin,
    subtotalBaseMax,
    discountPercent,
    discountLabel: tier.label,
    discountAmount: discountAmountMax,
    discountAmountMin,
    discountAmountMax,
    printCostPerUnit: 0,
    printTotal: 0,
    embroidery,
    totalPrice,
    totalPriceMin,
    totalPriceMax,
    averageUnitPrice,
    averageUnitPriceMin,
    dpPercent,
    dpAmount,
    dpAmountMin,
    remainingAmount,
    remainingAmountMin,
    estimatedDaysMin: product?.estimated_days_min ?? 14,
    estimatedDaysMax: product?.estimated_days_max ?? 21,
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
  const totalMin = quote.totalPriceMin ?? quote.totalPrice
  const totalMax = quote.totalPriceMax ?? quote.totalPrice
  const totalText =
    totalMin !== totalMax
      ? `${rupiah(totalMin)} – ${rupiah(totalMax)}`
      : rupiah(quote.totalPrice)
  const embroidery = quote.embroidery

  return [
    'Halo KEN KONVEKSI, saya ingin berkonsultasi & mengajukan estimasi pesanan kustom dari Web Katalog:',
    '',
    `*Nama Pemesan:* ${customerName || 'Calon Pelanggan'}`,
    `*Instansi/Brand:* ${organizationName || '-'}`,
    `*Kategori Produk:* ${product?.name ?? '-'}`,
    `*Kode Produk:* ${product?.product_code || product?.slug || '-'}`,
    `*Pilihan Bahan:* ${fabricName || '-'}`,
    `*Layanan:* ${quote.serviceTypeLabel ?? '-'}`,
    `*Penyedia Bahan:* ${quote.materialProviderLabel ?? '-'}`,
    `*Jumlah Pesanan:* ${quantity} pcs${
      quote.colorCount > 1 ? ` (${quote.colorCount} warna)` : ''
    }`,
    ...(embroidery?.enabled
      ? [
          `*Bordir:* ${embroidery.designCount} desain (jasa ${rupiah(
            embroidery.serviceTotal,
          )}, file ${rupiah(embroidery.fileTotal)})`,
        ]
      : []),
    `*Detail Tambahan:* ${notes || 'Tidak ada catatan tambahan'}`,
    '',
    `*Estimasi Total:* ${totalText}`,
    `*Estimasi DP (50%):* ${rupiah(quote.dpAmount)}`,
    `*Status Harga:* ${quote.pricingStatusLabel ?? '-'}${
      quote.requiresConfirmation && quote.pricingNote
        ? ` (${quote.pricingNote})`
        : ''
    }`,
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

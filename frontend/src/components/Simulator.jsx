import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, Copy, Loader2, MessageCircle, Minus, Plus } from 'lucide-react'
import { Container, Eyebrow, Heading } from './ui'
import { DEFAULT_QTY, SIZES } from '../data'
import { useCatalog } from '../context/CatalogContext'
import { estimateOrder } from '../lib/api'
import {
  buildFallbackMessage,
  fallbackQuote,
  rupiah,
  span,
  waLink,
} from '../lib/estimate'
import {
  EMBROIDERY_PRICING,
  MATERIAL_PROVIDER_LABELS,
  PRICING_STATUS_LABELS,
  SERVICE_TYPE_LABELS,
} from '../data/fallbackCatalog'

const Label = ({ children }) => <span className="mono-label block">{children}</span>

function Select({ value, onChange, children, ariaLabel }) {
  return (
    <div className="relative mt-2 border-b border-ink">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="w-full cursor-pointer appearance-none bg-transparent py-2 pr-6 text-[13px] outline-none"
      >
        {children}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" />
    </div>
  )
}

function StepHeader({ step, title, hint }) {
  return (
    <div className="flex items-start gap-3 border-b border-rule pb-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center border border-ink bg-ink font-mono text-[10px] font-semibold text-surface">
        {step}
      </span>
      <div className="min-w-0">
        <h3 className="text-[13px] font-bold leading-tight">{title}</h3>
        {hint && (
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{hint}</p>
        )}
      </div>
    </div>
  )
}

export default function Simulator({ productSlug, onProduct }) {
  const { products, getProduct } = useCatalog()
  const product = getProduct(productSlug) || products[0] || null

  const [customerName, setCustomerName] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [fabricCode, setFabricCode] = useState('')
  const [serviceType, setServiceType] = useState('')
  const [materialProvider, setMaterialProvider] = useState('')
  const [colorCount, setColorCount] = useState(1)
  const [useEmbroidery, setUseEmbroidery] = useState(false)
  const [embroideryDesignCount, setEmbroideryDesignCount] = useState(1)
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(DEFAULT_QTY)
  const [quote, setQuote] = useState(null)
  const [quoteError, setQuoteError] = useState('')
  const [loadingQuote, setLoadingQuote] = useState(false)
  const [copied, setCopied] = useState(false)

  const pricingOptions = product?.pricing_options ?? []

  const serviceTypes = useMemo(() => {
    const list = []
    for (const option of pricingOptions) {
      if (option?.service_type && !list.includes(option.service_type)) {
        list.push(option.service_type)
      }
    }
    return list
  }, [product?.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const providerOptions = useMemo(() => {
    const list = []
    for (const option of pricingOptions) {
      if (option.service_type !== serviceType) continue
      if (option?.material_provider && !list.includes(option.material_provider)) {
        list.push(option.material_provider)
      }
    }
    return list
  }, [product?.slug, serviceType]) // eslint-disable-line react-hooks/exhaustive-deps

  const activeRule = useMemo(() => {
    if (!pricingOptions.length) return null
    return (
      pricingOptions.find(
        (option) =>
          option.service_type === serviceType &&
          option.material_provider === materialProvider,
      ) ??
      pricingOptions.find((option) => option.service_type === serviceType) ??
      pricingOptions[0]
    )
  }, [product?.slug, serviceType, materialProvider]) // eslint-disable-line react-hooks/exhaustive-deps

  const serviceLabel = (type) =>
    pricingOptions.find((option) => option.service_type === type)?.service_type_label ??
    SERVICE_TYPE_LABELS[type] ??
    type

  const providerLabel = (provider) =>
    pricingOptions.find((option) => option.material_provider === provider)
      ?.material_provider_label ??
    MATERIAL_PROVIDER_LABELS[provider] ??
    provider

  useEffect(() => {
    if (!product) return
    setFabricCode(product.compatible_fabrics?.[0] ?? '')
    const firstOption = product.pricing_options?.[0] ?? null
    setServiceType(firstOption?.service_type ?? 'produksi')
    setMaterialProvider(firstOption?.material_provider ?? 'tidak_tercatat')
    setQuote(null)
    setQuoteError('')
  }, [product?.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  const changeServiceType = (value) => {
    setServiceType(value)
    const providers = pricingOptions
      .filter((option) => option.service_type === value)
      .map((option) => option.material_provider)
    if (!providers.includes(materialProvider)) {
      setMaterialProvider(providers[0] ?? '')
    }
  }

  const total = Object.values(qty).reduce((sum, value) => sum + value, 0)
  const safeColorCount = Math.max(1, Math.trunc(Number(colorCount)) || 1)
  const activeService = activeRule?.service_type ?? serviceType
  const isStock = activeService === 'stok'
  const minQuantity = Number(activeRule?.min_quantity ?? product?.min_order ?? 12)
  const minPerColor = isStock ? 1 : minQuantity
  const pcsPerColor = safeColorCount > 0 ? total / safeColorCount : total
  const tooFewTotal = Boolean(product) && total > 0 && total < minQuantity
  const tooFewPerColor =
    Boolean(product) && !isStock && total > 0 && pcsPerColor < minPerColor
  const moqBlocked = tooFewTotal || tooFewPerColor

  const bump = (size, delta) =>
    setQty((current) => ({ ...current, [size]: Math.max(0, current[size] + delta) }))
  const updateQty = (size, value) => {
    const parsed = value === '' ? 0 : Number.parseInt(value, 10)
    if (Number.isNaN(parsed)) return
    setQty((current) => ({ ...current, [size]: Math.max(0, parsed) }))
  }
  const updateColorCount = (value) => {
    if (value === '') {
      setColorCount(1)
      return
    }
    const parsed = Number.parseInt(value, 10)
    if (Number.isNaN(parsed)) return
    setColorCount(Math.min(100, Math.max(1, parsed)))
  }
  const updateEmbroideryDesignCount = (value) => {
    if (value === '') {
      setEmbroideryDesignCount(1)
      return
    }
    const parsed = Number.parseInt(value, 10)
    if (Number.isNaN(parsed)) return
    setEmbroideryDesignCount(Math.min(100, Math.max(1, parsed)))
  }

  const notes = note.trim()

  // Estimasi selalu dihitung server (pricingService) dengan debounce singkat.
  useEffect(() => {
    if (!product || !fabricCode || total < 1) {
      setQuote(null)
      setLoadingQuote(false)
      return undefined
    }

    let cancelled = false
    setLoadingQuote(true)

    const timer = window.setTimeout(async () => {
      try {
        const data = await estimateOrder({
          customer_name: customerName.trim() || 'Calon Pelanggan',
          organization_name: organizationName.trim() || undefined,
          product_slug: product.slug,
          fabric_code: fabricCode,
          quantity: total,
          color_count: safeColorCount,
          service_type: serviceType || undefined,
          material_provider: materialProvider || undefined,
          use_embroidery: useEmbroidery,
          embroidery_design_count: useEmbroidery
            ? Math.max(1, embroideryDesignCount)
            : 0,
          size_breakdown: Object.fromEntries(
            Object.entries(qty).map(([size, count]) => [size, Number(count) || 0]),
          ),
          notes: notes || undefined,
        })

        if (cancelled) return
        setQuote({
          ...data.quote,
          formatted_message: data.formatted_message,
          whatsapp_url: data.whatsapp_url,
          estimated_total: data.estimated_total,
          estimated_min: data.estimated_min,
          estimated_max: data.estimated_max,
          estimated_work_days: data.estimated_work_days,
          pricing_status: data.pricing_status,
          pricing_note: data.pricing_note,
          requires_confirmation: data.requires_confirmation,
          online: true,
        })
        setQuoteError('')
      } catch (error) {
        if (cancelled) return
        const localQuote = fallbackQuote(product, fabricCode, total, {
          serviceType,
          materialProvider,
          colorCount: safeColorCount,
          useEmbroidery,
          embroideryDesignCount: useEmbroidery ? embroideryDesignCount : 0,
        })
        const fabricName =
          product.materials.find((material) => material.code === fabricCode)?.name ??
          fabricCode
        const message = buildFallbackMessage({
          customerName,
          organizationName,
          product,
          fabricName,
          quantity: total,
          notes,
          quote: localQuote,
        })
        setQuote({
          ...localQuote,
          formatted_message: message,
          whatsapp_url: waLink(message),
          online: false,
        })
        setQuoteError(
          error?.message
            ? `Server estimasi tidak tersedia (${error.message}). Sementara memakai hitungan lokal dataset DS.`
            : 'Server estimasi tidak tersedia. Sementara memakai hitungan lokal dataset DS.',
        )
      } finally {
        if (!cancelled) setLoadingQuote(false)
      }
    }, 450)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [
    product,
    fabricCode,
    total,
    customerName,
    organizationName,
    notes,
    serviceType,
    materialProvider,
    safeColorCount,
    useEmbroidery,
    embroideryDesignCount,
    qty,
  ])

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const fabricName =
    product?.materials.find((material) => material.code === fabricCode)?.name ??
    fabricCode
  const message = quote?.formatted_message ?? ''
  const whatsappUrl = quote?.whatsapp_url ?? (message ? waLink(message) : undefined)
  const disabled = !quote || moqBlocked || loadingQuote

  const quoteMin = quote?.totalPriceMin ?? quote?.totalPrice
  const quoteMax = quote?.totalPriceMax ?? quote?.totalPrice
  const totalRange =
    quote && quoteMin != null && quoteMax != null ? span(quoteMin, quoteMax) : ''
  const dpRange = quote
    ? span(quote.dpAmountMin ?? quote.dpAmount, quote.dpAmount)
    : ''
  const remainingRange = quote
    ? span(
        quote.remainingAmountMin ?? quote.remainingAmount,
        quote.remainingAmount,
      )
    : ''
  const unitBaseRange = quote
    ? span(
        quote.unitBasePriceMin ?? quote.unitBasePrice,
        quote.unitBasePriceMax ?? quote.unitBasePrice,
      )
    : ''
  const averageRange = quote
    ? span(
        quote.averageUnitPriceMin ?? quote.averageUnitPrice,
        quote.averageUnitPrice,
      )
    : ''

  const embroideryFileFree = total >= EMBROIDERY_PRICING.freeFileThreshold
  const embroideryServiceTotal = useEmbroidery
    ? total * EMBROIDERY_PRICING.servicePricePerPcs
    : 0
  const embroideryFileTotal =
    useEmbroidery && !embroideryFileFree
      ? Math.max(1, embroideryDesignCount) *
        EMBROIDERY_PRICING.filePricePerDesignUnder100
      : 0

  const copy = async () => {
    if (!message) return
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
    } catch {
      window.prompt('Salin pesan ini:', message)
    }
  }

  if (!product) {
    return (
      <section id="simulasi" className="scroll-mt-24 py-24">
        <Container>
          <div className="animate-pulse border border-ink bg-surface p-8">
            <div className="h-6 w-1/3 bg-rule" />
            <div className="mt-4 h-40 w-full bg-rule" />
          </div>
        </Container>
      </section>
    )
  }

  const activeStatusLabel =
    activeRule?.status_label ??
    (activeRule?.status_rule
      ? PRICING_STATUS_LABELS[activeRule.status_rule] ?? activeRule.status_rule
      : '')
  const activeRequiresConfirmation =
    activeRule?.requires_confirmation ??
    (activeRule?.status_rule ? activeRule.status_rule !== 'terkunci' : false)

  const detailRows = [
    ['Layanan', quote?.serviceTypeLabel ?? activeRule?.service_type_label ?? serviceLabel(activeService)],
    [
      'Penyedia bahan',
      quote?.materialProviderLabel ??
        activeRule?.material_provider_label ??
        providerLabel(materialProvider),
    ],
    ['Jumlah warna', `${quote?.colorCount ?? safeColorCount} warna`],
    quote?.embroidery?.enabled && [
      'Bordir',
      `${quote.embroidery.designCount} desain`,
    ],
    quote?.embroidery?.enabled && [
      'Jasa bordir total',
      rupiah(quote.embroidery.serviceTotal),
    ],
    quote?.embroidery?.enabled && [
      'Biaya file bordir',
      quote.embroidery.freeFile ? 'Gratis' : rupiah(quote.embroidery.fileTotal),
    ],
    quote && ['Harga satuan', unitBaseRange],
    quote &&
      quote.discountPercent > 0 && [
        `Potongan jumlah (${quote.discountPercent}%)`,
        `- ${rupiah(quote.discountAmount)}`,
      ],
    quote && ['Rata-rata / pcs', averageRange],
  ].filter(Boolean)

  return (
    <section id="simulasi" className="scroll-mt-24 py-24">
      <Container>
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <Eyebrow>Simulasi pesanan</Eyebrow>
            <Heading className="mt-3 max-w-[620px]">
              Hitung perkiraan harga, lalu kirim ke WhatsApp.
            </Heading>
          </div>
          <p className="text-[11px] leading-relaxed text-muted lg:text-right">
            Tidak ada pembayaran di website.<br />Harga final dikonfirmasi Owner.
          </p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start xl:grid-cols-[minmax(0,1fr)_460px]">
          {/* Form */}
          <div className="min-w-0 space-y-8 border border-ink bg-surface p-4 sm:p-8">
            {/* Langkah 1 */}
            <div className="space-y-5">
              <StepHeader
                step="1"
                title="Data Pemesan"
                hint="Nama dan instansi dipakai pada ringkasan pesan WhatsApp."
              />
              <div className="grid gap-6 sm:grid-cols-2">
                <label>
                  <Label>Nama pemesan *</Label>
                  <input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nama lengkap"
                    className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle"
                  />
                </label>
                <label>
                  <Label>Instansi / brand (opsional)</Label>
                  <input
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Nama komunitas / perusahaan"
                    className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle"
                  />
                </label>
              </div>
            </div>

            {/* Langkah 2 */}
            <div className="space-y-5">
              <StepHeader
                step="2"
                title="Produk & Opsi"
                hint="Pilih produk, bahan, layanan, warna, dan opsi bordir."
              />

              <div className="grid gap-6 sm:grid-cols-2">
                <label>
                  <Label>Produk *</Label>
                  <Select value={product.slug} onChange={onProduct} ariaLabel="Pilih produk">
                    {products.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {item.product_code ? `${item.product_code} · ` : ''}
                        {item.name}
                      </option>
                    ))}
                  </Select>
                </label>
                <label>
                  <Label>Bahan *</Label>
                  <Select value={fabricCode} onChange={setFabricCode} ariaLabel="Pilih bahan">
                    {product.materials.map((material) => (
                      <option key={material.code} value={material.code}>
                        {material.name}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
              <p className="max-w-[520px] text-[11px] leading-relaxed text-muted">
                {product.materials.find((material) => material.code === fabricCode)
                  ?.characteristics || product.description}
              </p>

              <div className="grid gap-6 sm:grid-cols-2">
                <label>
                  <Label>Jenis layanan *</Label>
                  <Select
                    value={serviceType}
                    onChange={changeServiceType}
                    ariaLabel="Pilih jenis layanan"
                  >
                    {serviceTypes.map((type) => (
                      <option key={type} value={type}>
                        {serviceLabel(type)}
                      </option>
                    ))}
                  </Select>
                </label>
                <label>
                  <Label>Penyedia bahan *</Label>
                  <Select
                    value={materialProvider}
                    onChange={setMaterialProvider}
                    ariaLabel="Pilih penyedia bahan"
                  >
                    {providerOptions.map((provider) => (
                      <option key={provider} value={provider}>
                        {providerLabel(provider)}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>

              {activeRule && (
                <div className="border border-rule bg-paper px-4 py-3 text-[11px] leading-relaxed text-ink">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {activeRule.component_name || activeRule.rule_code}
                    </span>
                    <span className="font-mono text-[10px] font-semibold">
                      {span(
                        Number(activeRule.min_unit_price) || 0,
                        Number(activeRule.max_unit_price) || 0,
                      )}{' '}
                      /pcs
                    </span>
                  </div>
                  <p className="mt-1 text-muted">
                    MOQ {activeRule.min_quantity} pcs
                    {activeRule.service_type === 'stok'
                      ? ' (pembelian stok bebas mulai 1 pcs)'
                      : ' per warna; ukuran boleh dicampur dalam satu warna.'}
                  </p>
                  {activeRequiresConfirmation && (
                    <p className="mt-2 border-t border-rule pt-2 text-muted">
                      <span className="mr-2 inline-flex border border-ink bg-surface px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-ink">
                        {activeStatusLabel}
                      </span>
                      {activeRule.notes}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="min-w-0">
                  <Label>Jumlah warna *</Label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    inputMode="numeric"
                    value={colorCount}
                    onChange={(e) => updateColorCount(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    aria-label="Jumlah warna"
                    className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] tabular-nums outline-none"
                  />
                  <span className="mt-1 block text-[10px] leading-relaxed text-muted">
                    {isStock
                      ? 'Pembelian stok bebas mulai 1 pcs selama stok tersedia.'
                      : `MOQ ${minPerColor} pcs per warna untuk ${serviceLabel(
                          activeService,
                        ).toLowerCase()}.`}
                  </span>
                </label>

                <div className="min-w-0 border border-ink bg-paper p-4">
                  <Label>Opsi bordir</Label>
                  <label className="mt-2 flex cursor-pointer items-center gap-2 text-[13px] font-medium">
                    <input
                      type="checkbox"
                      checked={useEmbroidery}
                      onChange={(e) => setUseEmbroidery(e.target.checked)}
                      className="h-4 w-4 shrink-0 cursor-pointer accent-ink"
                    />
                    Tambah jasa bordir
                  </label>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
                    Rp15.000/pcs + Rp35.000/desain untuk 1–100 pcs; biaya file
                    gratis mulai 101 pcs.
                  </p>
                  {useEmbroidery && (
                    <div className="mt-3 grid gap-2 border-t border-rule pt-3">
                      <label className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="text-muted">Jumlah desain bordir</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          step={1}
                          inputMode="numeric"
                          value={embroideryDesignCount}
                          onChange={(e) =>
                            updateEmbroideryDesignCount(e.target.value)
                          }
                          onFocus={(e) => e.target.select()}
                          aria-label="Jumlah desain bordir"
                          className="w-20 border-b border-ink bg-transparent py-1 text-right text-[12px] tabular-nums outline-none"
                        />
                      </label>
                      {total > 0 && (
                        <p className="text-[10px] leading-relaxed text-muted">
                          Perkiraan tambahan:{' '}
                          <span className="font-mono font-semibold text-ink">
                            {rupiah(embroideryServiceTotal + embroideryFileTotal)}
                          </span>
                          {embroideryFileFree
                            ? ' (biaya file gratis)'
                            : ` (jasa ${rupiah(
                                embroideryServiceTotal,
                              )} + file ${rupiah(embroideryFileTotal)})`}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Langkah 3 */}
            <div className="space-y-5">
              <StepHeader
                step="3"
                title="Ukuran & Catatan"
                hint="Isi jumlah per ukuran. Ukuran boleh dicampur dalam satu warna."
              />

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Jumlah per ukuran *</Label>
                  <span className="border border-ink bg-paper px-2 py-0.5 font-mono text-[10px] font-semibold">
                    Total {total} pcs
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-5 border border-ink">
                  {SIZES.map((size, index) => (
                    <div
                      key={size}
                      className={`min-w-0 p-2 text-center sm:p-3 ${
                        index ? 'border-l border-ink' : ''
                      } ${qty[size] ? 'bg-rule/60' : ''}`}
                    >
                      <p className="font-mono text-[9px]">{size}</p>
                      <div className="mt-2 flex items-center justify-between gap-0.5">
                        <button
                          type="button"
                          aria-label={`Kurangi ${size}`}
                          onClick={() => bump(size, -1)}
                          className="shrink-0 cursor-pointer text-muted hover:text-ink"
                        >
                          <Minus size={12} />
                        </button>
                        <input
                          type="number"
                          min={0}
                          inputMode="numeric"
                          aria-label={`Jumlah ${size}`}
                          value={qty[size]}
                          onChange={(e) => updateQty(size, e.target.value)}
                          onFocus={(e) => e.target.select()}
                          className="w-full min-w-0 bg-transparent text-center text-[13px] tabular-nums outline-none [appearance:textfield] sm:text-[15px] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          aria-label={`Tambah ${size}`}
                          onClick={() => bump(size, 1)}
                          className="shrink-0 cursor-pointer text-muted hover:text-ink"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {tooFewTotal && (
                  <p className="mt-2 text-[11px] font-medium text-ink">
                    Minimal order {minQuantity} pcs untuk layanan{' '}
                    {serviceLabel(activeService)} — tambah jumlah untuk melanjutkan.
                  </p>
                )}
                {tooFewPerColor && (
                  <p className="mt-2 text-[11px] font-medium text-ink">
                    MOQ {minPerColor} pcs per warna. Saat ini{' '}
                    {Number.isInteger(pcsPerColor)
                      ? pcsPerColor
                      : pcsPerColor.toFixed(2)}{' '}
                    pcs per warna dari {safeColorCount} warna. Ukuran boleh
                    dicampur dalam satu warna.
                  </p>
                )}
                {!moqBlocked && total > 0 && !isStock && (
                  <p className="mt-2 text-[11px] text-muted">
                    Rata-rata{' '}
                    {Number.isInteger(pcsPerColor)
                      ? pcsPerColor
                      : pcsPerColor.toFixed(2)}{' '}
                    pcs per warna dari {safeColorCount} warna.
                  </p>
                )}
              </div>

              <label className="block">
                <Label>Catatan (opsional)</Label>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Bordir nama di dada kanan, dibutuhkan sebelum 20 Des"
                  className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle"
                />
              </label>
            </div>

            {quoteError && (
              <p className="border border-ink bg-paper px-3 py-2 text-[11px] leading-relaxed text-ink">
                {quoteError}
              </p>
            )}
          </div>

          {/* Ringkasan */}
          <aside className="min-w-0 border border-ink bg-night p-5 text-white sm:p-6 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/70">
                Ringkasan estimasi
              </p>
              {loadingQuote && (
                <Loader2 size={13} className="animate-spin text-white/70" />
              )}
            </div>

            <div className="mt-4 border-b border-white/15 pb-4">
              <p className="text-[13px] font-semibold leading-snug">
                {product.name} x {total} pcs
              </p>
              <p className="mt-1 text-[11px] text-white/70">
                {fabricName} · {product.product_code || product.slug}
              </p>
            </div>

            <dl className="mt-4 space-y-2 text-[11px]">
              {detailRows.map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4">
                  <dt className="text-white/70">{key}</dt>
                  <dd className="text-right font-mono">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 border-t border-white/15 pt-4">
              <p className="text-[11px] text-white/70">Estimasi total</p>
              {quote ? (
                <p className="mt-1.5 break-words font-serif text-[28px] leading-[1.08] sm:text-[32px]">
                  {totalRange}
                </p>
              ) : (
                <p className="mt-1.5 font-serif text-[28px] leading-tight sm:text-[32px]">
                  {loadingQuote ? 'Menghitung...' : 'Hubungi Owner'}
                </p>
              )}
            </div>

            {quote && (
              <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-[11px]">
                <div className="flex justify-between gap-4">
                  <span className="text-white/70">DP 50%</span>
                  <span className="text-right font-mono">{dpRange}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/70">Sisa pembayaran</span>
                  <span className="text-right font-mono">{remainingRange}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/70">Estimasi pengerjaan</span>
                  <span className="font-mono">
                    {quote.estimatedDaysMin}-{quote.estimatedDaysMax} hari
                  </span>
                </div>
                {quote.pricingStatusLabel && (
                  <div className="mt-3 border border-white/25 px-3 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-white/75">
                        Status harga
                      </span>
                      <span className="border border-white/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white">
                        {quote.pricingStatusLabel}
                      </span>
                    </div>
                    {quote.requiresConfirmation && quote.pricingNote && (
                      <p className="mt-1.5 text-[10px] leading-relaxed text-white/80">
                        {quote.pricingNote}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {quote?.warnings?.length > 0 && (
              <ul className="mt-4 space-y-1.5 border border-white/25 px-3 py-2.5 text-[10px] leading-relaxed text-white/80">
                {quote.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}

            <p className="mt-4 border border-white/25 px-3 py-2.5 text-[10px] leading-relaxed text-white/75">
              {quote?.online === false
                ? 'Mode offline: estimasi lokal dataset DS sementara. Harga final, DP, dan ongkir dikonfirmasi Owner.'
                : 'Estimasi dihitung server dari katalog dataset DS. Harga final, DP, dan ongkir dikonfirmasi Owner.'}
            </p>

            <a
              href={disabled ? undefined : whatsappUrl}
              target="_blank"
              rel="noreferrer"
              aria-disabled={disabled}
              className={`mt-5 flex items-center justify-center gap-2 bg-surface px-5 py-3 text-[12px] font-bold text-ink transition ${
                disabled
                  ? 'pointer-events-none opacity-40'
                  : 'hover:bg-white'
              }`}
            >
              <MessageCircle size={14} /> Kirim ke WhatsApp
            </a>
            <p className="mt-2 text-[10px] leading-relaxed text-white/75">
              Punya referensi desain? Kirim gambarnya langsung di chat WhatsApp
              setelah terbuka.
            </p>
            <button
              onClick={copy}
              disabled={!message}
              className="mx-auto mt-4 flex cursor-pointer items-center gap-1.5 text-[11px] underline underline-offset-4 hover:text-white/70 disabled:opacity-40"
            >
              {copied ? (
                <>
                  <Check size={12} /> Tersalin
                </>
              ) : (
                <>
                  <Copy size={12} /> Salin pesan saja
                </>
              )}
            </button>
          </aside>
        </div>
      </Container>
    </section>
  )
}

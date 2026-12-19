import { useEffect, useState } from 'react'
import { Check, ChevronDown, Copy, Loader2, MessageCircle, Minus, Plus, Upload } from 'lucide-react'
import { Container, Eyebrow, Heading } from './ui'
import { COLORS, DEFAULT_QTY, SIZES } from '../data'
import { useCatalog } from '../context/CatalogContext'
import { estimateOrder } from '../lib/api'
import {
  buildFallbackMessage,
  fallbackQuote,
  rupiah,
  waLink,
} from '../lib/estimate'

const Label = ({ children }) => <span className="mono-label block">{children}</span>

function Select({ value, onChange, children }) {
  return (
    <div className="relative mt-2 border-b border-ink">
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full cursor-pointer appearance-none bg-transparent py-2 pr-6 text-[13px] outline-none">
        {children}
      </select>
      <ChevronDown size={13} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" />
    </div>
  )
}

export default function Simulator({ productSlug, onProduct }) {
  const { products, getProduct } = useCatalog()
  const product = getProduct(productSlug) || products[0] || null

  const [customerName, setCustomerName] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [fabricCode, setFabricCode] = useState('')
  const [color, setColor] = useState('Hitam')
  const [file, setFile] = useState('')
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(DEFAULT_QTY)
  const [quote, setQuote] = useState(null)
  const [quoteError, setQuoteError] = useState('')
  const [loadingQuote, setLoadingQuote] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!product) return
    setFabricCode(product.compatible_fabrics[0] ?? '')
    setQuote(null)
    setQuoteError('')
  }, [product?.slug])

  const total = Object.values(qty).reduce((sum, value) => sum + value, 0)
  const tooFew = Boolean(product) && total < product.min_order
  const bump = (size, delta) =>
    setQty((current) => ({ ...current, [size]: Math.max(0, current[size] + delta) }))
  const updateQty = (size, value) => {
    const parsed = value === '' ? 0 : Number.parseInt(value, 10)
    if (Number.isNaN(parsed)) return
    setQty((current) => ({ ...current, [size]: Math.max(0, parsed) }))
  }

  const notes = [note.trim(), file && `File desain: ${file}`]
    .filter(Boolean)
    .join(' ')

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
          notes: notes || undefined,
        })

        if (cancelled) return
        setQuote({
          ...data.quote,
          formatted_message: data.formatted_message,
          whatsapp_url: data.whatsapp_url,
          estimated_total: data.estimated_total,
          estimated_work_days: data.estimated_work_days,
          online: true,
        })
        setQuoteError('')
      } catch (error) {
        if (cancelled) return
        const localQuote = fallbackQuote(product, fabricCode, total)
        const fabricName =
          product.materials.find((material) => material.code === fabricCode)?.name ?? fabricCode
        setQuote({
          ...localQuote,
          formatted_message: buildFallbackMessage({
            customerName,
            organizationName,
            product,
            fabricName,
            quantity: total,
            notes,
            quote: localQuote,
          }),
          whatsapp_url: waLink(
            buildFallbackMessage({
              customerName,
              organizationName,
              product,
              fabricName,
              quantity: total,
              notes,
              quote: localQuote,
            }),
          ),
          online: false,
        })
        setQuoteError(
          error?.message
            ? `Server estimasi tidak tersedia (${error.message}). Sementara memakai hitungan lokal.`
            : 'Server estimasi tidak tersedia. Sementara memakai hitungan lokal.',
        )
      } finally {
        if (!cancelled) setLoadingQuote(false)
      }
    }, 450)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [product, fabricCode, total, customerName, organizationName, notes])

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timer)
  }, [copied])

  const fabricName =
    product?.materials.find((material) => material.code === fabricCode)?.name ?? fabricCode
  const printName = quote?.printMethodName ?? 'Dihitung server'
  const message = quote?.formatted_message ?? ''
  const whatsappUrl = quote?.whatsapp_url ?? (message ? waLink(message) : undefined)
  const disabled = !quote || tooFew || loadingQuote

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

  return (
    <section id="simulasi" className="scroll-mt-24 py-24">
      <Container>
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <Eyebrow>Simulasi pesanan</Eyebrow>
            <Heading className="mt-3 max-w-[620px]">Hitung perkiraan harga, lalu kirim ke WhatsApp.</Heading>
          </div>
          <p className="text-[11px] leading-relaxed text-muted lg:text-right">
            Tidak ada pembayaran di website.<br />Harga final dikonfirmasi Owner.
          </p>
        </div>

        <div className="mt-8 grid border border-ink lg:grid-cols-[1fr_460px]">
          {/* Form */}
          <div className="space-y-7 bg-surface p-8">
            <div className="grid gap-6 sm:grid-cols-2">
              <label><Label>Nama pemesan *</Label>
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle"
                />
              </label>
              <label><Label>Instansi / brand (opsional)</Label>
                <input
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Nama komunitas / perusahaan"
                  className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle"
                />
              </label>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <label><Label>Produk *</Label>
                <Select value={product.slug} onChange={onProduct}>
                  {products.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </Select>
              </label>
              <label><Label>Bahan *</Label>
                <Select value={fabricCode} onChange={setFabricCode}>
                  {product.materials.map((material) => (
                    <option key={material.code} value={material.code}>
                      {material.name}{material.price ? ` - ${rupiah(material.price)}` : ''}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <p className="-mt-3 max-w-[520px] text-[11px] leading-relaxed text-muted">
              {product.materials.find((material) => material.code === fabricCode)?.characteristics || product.description}
            </p>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <Label>Metode cetak (dari katalog)</Label>
                <div className="mt-2 flex items-center justify-between gap-3 border-b border-ink py-2 text-[13px]">
                  <span className="truncate">{printName}</span>
                  {loadingQuote && <Loader2 size={13} className="animate-spin text-muted" />}
                </div>
              </div>
              <label className="relative block"><Label>File desain (opsional)</Label>
                <input type="file" accept="image/*,.pdf,.ai,.cdr" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => setFile(e.target.files[0]?.name || '')} />
                <div className="mt-2 flex items-center justify-between border-b border-ink py-2 text-[13px]">
                  <span className={`truncate ${file ? '' : 'text-subtle'}`}>{file || 'Pilih file...'}</span><Upload size={13} />
                </div>
              </label>
            </div>

            {/* <div>
              <Label>Warna</Label>
              <div className="mt-3 flex items-center gap-2">
                {COLORS.map((option) => (
                  <button key={option.name} aria-label={option.name} aria-pressed={color === option.name} onClick={() => setColor(option.name)}
                    className={`h-7 w-7 cursor-pointer border p-0.5 ${color === option.name ? 'border-ink' : 'border-rule'}`}>
                    <span className="block h-full w-full" style={{ background: option.hex }} />
                  </button>
                ))}
                <span className="ml-1 text-[11px] text-muted">{color}</span>
              </div>
            </div> */}

            <div>
              <div className="flex justify-between"><Label>Jumlah per ukuran *</Label><span className="font-mono text-[10px]">Total {total} pcs</span></div>
              <div className="mt-3 grid grid-cols-5 border border-ink">
                {SIZES.map((size, index) => (
                  <div key={size} className={`p-3 text-center ${index ? 'border-l border-ink' : ''} ${qty[size] ? 'bg-rule/60' : ''}`}>
                    <p className="font-mono text-[9px]">{size}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <button type="button" aria-label={`Kurangi ${size}`} onClick={() => bump(size, -1)} className="shrink-0 cursor-pointer text-muted hover:text-ink"><Minus size={12} /></button>
                      <input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        aria-label={`Jumlah ${size}`}
                        value={qty[size]}
                        onChange={(e) => updateQty(size, e.target.value)}
                        onFocus={(e) => e.target.select()}
                        className="w-full min-w-0 bg-transparent text-center text-[15px] tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button type="button" aria-label={`Tambah ${size}`} onClick={() => bump(size, 1)} className="shrink-0 cursor-pointer text-muted hover:text-ink"><Plus size={12} /></button>
                    </div>
                  </div>
                ))}
              </div>
              {tooFew && <p className="mt-2 text-[11px] font-medium">Minimal order {product.min_order} pcs - tambah jumlah untuk melanjutkan.</p>}
            </div>

            <label className="block"><Label>Catatan (opsional)</Label>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bordir nama di dada kanan, dibutuhkan sebelum 20 Des"
                className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle" />
            </label>

            {quoteError && (
              <p className="border border-ink bg-paper px-3 py-2 text-[11px] leading-relaxed text-muted">{quoteError}</p>
            )}
          </div>

          {/* Ringkasan */}
          <aside className="bg-night p-8 text-white">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">Ringkasan estimasi</p>
            <dl className="mt-5 space-y-3 text-[11px]">
              {[
                [`${product.name} x ${total} pcs`, fabricName],
                ['Metode cetak', printName],
                quote && [`Potongan jumlah (${quote.discountPercent}%)`, `- ${rupiah(quote.discountAmount)}`],
                quote && ['Harga bahan / pcs', rupiah(quote.unitBasePrice)],
                quote && quote.printCostPerUnit > 0 && ['Biaya cetak / pcs', rupiah(quote.printCostPerUnit)],
                quote && ['Rata-rata / pcs', rupiah(quote.averageUnitPrice)],
              ].filter(Boolean).map(([key, value]) => (
                <div key={key} className="flex justify-between gap-4"><dt className="text-white/60">{key}</dt><dd className="font-mono text-right">{value}</dd></div>
              ))}
            </dl>
            <hr className="my-5 border-white/15" />
            <p className="text-[11px] text-white/60">Estimasi total</p>
            {quote ? (
              <p className="mt-2 font-serif text-[36px] leading-[1.05]">{rupiah(quote.totalPrice)}</p>
            ) : (
              <p className="mt-2 font-serif text-[32px] leading-tight">{loadingQuote ? 'Menghitung...' : 'Hubungi Owner'}</p>
            )}
            {quote && (
              <div className="mt-4 space-y-2 border-t border-white/15 pt-4 text-[11px]">
                <div className="flex justify-between"><span className="text-white/60">DP 50%</span><span className="font-mono">{rupiah(quote.dpAmount)}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Sisa pembayaran</span><span className="font-mono">{rupiah(quote.remainingAmount)}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Estimasi pengerjaan</span><span className="font-mono">{quote.estimatedDaysMin}-{quote.estimatedDaysMax} hari</span></div>
              </div>
            )}

            {quote?.warnings?.length > 0 && (
              <ul className="mt-4 space-y-2 border border-white/20 p-3 text-[10px] leading-relaxed text-white/70">
                {quote.warnings.map((warning) => <li key={warning}>{warning}</li>)}
              </ul>
            )}

            <p className="mt-5 border border-white/20 p-3 text-[10px] leading-relaxed text-white/60">
              {quote?.online === false
                ? 'Mode offline: estimasi lokal sementara. Harga final, DP, dan ongkir dikonfirmasi Owner.'
                : 'Estimasi dihitung server dari katalog kanonik. Harga final, DP, dan ongkir dikonfirmasi Owner.'}
            </p>
            <a href={disabled ? undefined : whatsappUrl} target="_blank" rel="noreferrer" aria-disabled={disabled}
              className={`mt-5 flex items-center justify-center gap-2 bg-surface px-5 py-3 text-[12px] font-bold text-ink transition ${disabled ? 'pointer-events-none opacity-40' : 'hover:bg-white'}`}>
              <MessageCircle size={14} /> Kirim ke WhatsApp
            </a>
            <button onClick={copy} disabled={!message} className="mx-auto mt-4 flex cursor-pointer items-center gap-1.5 text-[11px] underline underline-offset-4 hover:text-white/70 disabled:opacity-40">
              {copied ? <><Check size={12} /> Tersalin</> : <><Copy size={12} /> Salin pesan saja</>}
            </button>
          </aside>
        </div>
      </Container>
    </section>
  )
}

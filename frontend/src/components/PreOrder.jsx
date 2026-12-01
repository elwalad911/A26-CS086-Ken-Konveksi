import { useState } from 'react'
import { ArrowRight, ChevronDown, Clock, Minus, Plus, Sparkles, Upload } from 'lucide-react'
import Icon from './Icon'
import { Btn, Container, Eyebrow, SectionTitle } from './ui'
import {
  BATCH, BULK, ETA, ORDER_COLORS, ORDER_PRINTS, ORDER_PRODUCTS, PAYMENTS, SHIPPING, SIZES, STEPS, rp,
} from '../data'
import { useCountdown } from '../hooks/useCountdown'

function Countdown() {
  const t = useCountdown(BATCH.closes)
  const pct = Math.round((BATCH.filled / BATCH.total) * 100)
  return (
    <div className="w-full rounded-3xl border border-white/10 bg-white/5 p-5 lg:w-[360px]">
      <div className="flex items-center justify-between text-[11px]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/20 px-2.5 py-1 font-bold text-[#4ADE80]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" /> Batch #{BATCH.no} Aktif
        </span>
        <span className="text-subtle">Tutup {BATCH.closesLabel}</span>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {Object.entries(t).map(([label, v]) => (
          <div key={label} className="rounded-xl border border-white/10 bg-white/5 py-2 text-center">
            <p className="text-2xl font-extrabold tabular-nums text-white">{String(v).padStart(2, '0')}</p>
            <p className="text-[9px] text-subtle">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-between text-[11px]">
        <span className="font-bold text-white">Slot terisi {BATCH.filled} / {BATCH.total} pcs</span>
        <span className="font-bold text-brand-light">{pct}%</span>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#ff4d6d]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

const Field = ({ label, children }) => (
  <label className="block">
    <span className="text-[11px] font-medium text-muted">{label}</span>
    <div className="relative mt-1.5">{children}</div>
  </label>
)

const Select = ({ value, onChange, options }) => (
  <>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full cursor-pointer appearance-none rounded-xl border border-line bg-cream px-4 py-3 pr-9 text-xs font-semibold outline-none focus:border-brand"
    >
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
    <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
  </>
)

export default function PreOrder() {
  const [step, setStep] = useState(2)
  const [product, setProduct] = useState(ORDER_PRODUCTS[0].name)
  const [color, setColor] = useState('Hitam')
  const [print, setPrint] = useState(ORDER_PRINTS[0].name)
  const [file, setFile] = useState('logo-himatif.png')
  const [qty, setQty] = useState({ S: 4, M: 10, L: 12, XL: 6, XXL: 2 })

  const total = Object.values(qty).reduce((a, b) => a + b, 0)
  const base = ORDER_PRODUCTS.find((p) => p.name === product).price
  const pr = ORDER_PRINTS.find((p) => p.name === print)
  const subtotal = base * total
  const printTotal = pr.extra * total
  const discount = total >= BULK.minQty ? BULK.perPcs * total : 0
  const shipping = total ? SHIPPING : 0
  const grand = subtotal + printTotal - discount + shipping
  const dp = Math.round(grand / 2)

  const bump = (s, d) => setQty((q) => ({ ...q, [s]: Math.max(0, q[s] + d) }))
  const Row = ({ k, v, bold, accent }) => (
    <div className="flex justify-between text-xs">
      <span className="text-muted">{k}</span>
      <span className={`${bold ? 'font-bold' : 'font-semibold'} ${accent ? 'text-brand' : ''}`}>{v}</span>
    </div>
  )

  return (
    <section id="pre-order" className="scroll-mt-24 bg-navy py-24 text-white">
      <Container>
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
          <div className="max-w-[560px]">
            <Eyebrow>Sistem Pre-Order</Eyebrow>
            <SectionTitle className="mt-3">Pesan sekarang, bayar DP 50%, terima 7–14 hari.</SectionTitle>
            <p className="mt-4 text-[13px] leading-relaxed text-subtle">
              Pre-order per batch bikin harga lebih murah karena produksi dilakukan serentak. Pantau statusnya kapan saja
              lewat halaman Lacak Pesanan.
            </p>
          </div>
          <Countdown />
        </div>

        <ol className="mt-10 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <button
                onClick={() => setStep(i)}
                className={`relative h-full w-full cursor-pointer rounded-2xl border p-4 text-left transition ${i === step ? 'border-brand bg-brand' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
              >
                <span className="absolute right-4 top-3 text-xl font-extrabold text-white/20">{String(i + 1).padStart(2, '0')}</span>
                <span className={`grid h-8 w-8 place-items-center rounded-lg ${i === step ? 'bg-white/20' : 'bg-white/10'}`}>
                  <Icon name={s.icon} size={15} />
                </span>
                <p className="mt-4 text-xs font-bold">{s.title}</p>
                <p className={`mt-1 text-[10px] leading-snug ${i === step ? 'text-white/80' : 'text-subtle'}`}>{s.text}</p>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
          {/* Form */}
          <div className="rounded-3xl bg-white p-8 text-ink">
            <h3 className="text-lg font-extrabold">Form Pre-Order</h3>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Produk"><Select value={product} onChange={setProduct} options={ORDER_PRODUCTS.map((p) => p.name)} /></Field>
              <Field label="Warna"><Select value={color} onChange={setColor} options={ORDER_COLORS} /></Field>
              <Field label="Jenis Sablon"><Select value={print} onChange={setPrint} options={ORDER_PRINTS.map((p) => p.name)} /></Field>
              <Field label="Upload Desain">
                <input type="file" accept="image/*,.pdf,.ai,.psd,.cdr" className="absolute inset-0 z-10 cursor-pointer opacity-0"
                  onChange={(e) => e.target.files[0] && setFile(e.target.files[0].name)} />
                <div className="flex items-center justify-between rounded-xl border border-line bg-cream px-4 py-3 text-xs font-semibold">
                  <span className="truncate">{file}</span><Upload size={14} className="text-muted" />
                </div>
              </Field>
            </div>

            <p className="mt-5 text-[11px] font-medium text-muted">Jumlah per Ukuran</p>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {SIZES.map((s) => (
                <div key={s} className="rounded-xl border border-brand/40 bg-brand-soft p-3 text-center">
                  <p className="text-xs font-bold">{s}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <button aria-label={`Kurangi ${s}`} onClick={() => bump(s, -1)} className="cursor-pointer text-muted"><Minus size={12} /></button>
                    <span className="text-xs font-bold tabular-nums">{qty[s]}</span>
                    <button aria-label={`Tambah ${s}`} onClick={() => bump(s, 1)} className="grid h-5 w-5 cursor-pointer place-items-center rounded bg-brand text-white"><Plus size={12} /></button>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-4 flex items-center gap-2 rounded-xl bg-[#EEF4FF] px-4 py-3 text-[11px] text-[#1E3A8A]">
              <Sparkles size={12} /> Tips: order ≥ {BULK.minQty} pcs dapat potongan {rp(BULK.perPcs)}/pcs otomatis.
            </p>
          </div>

          {/* Ringkasan */}
          <aside className="rounded-3xl bg-cream p-6 text-ink">
            <h3 className="text-lg font-extrabold">Ringkasan Pesanan</h3>
            <div className="mt-5 space-y-3">
              <Row k={`${product} × ${total}`} v={rp(subtotal)} bold />
              <Row k={pr.short} v={printTotal ? rp(printTotal) : 'Termasuk'} bold />
              {discount > 0 && <Row k={`Diskon ≥ ${BULK.minQty} pcs`} v={`– ${rp(discount)}`} accent />}
              <Row k="Ongkir (estimasi)" v={rp(shipping)} bold />
            </div>
            <hr className="my-4 border-line" />
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-bold">Total</span>
              <span className="text-xl font-extrabold tracking-tight">{rp(grand)}</span>
            </div>
            <div className="mt-2"><Row k="DP 50% dibayar sekarang" v={rp(dp)} bold accent /></div>
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-[11px] font-medium">
              <Clock size={12} className="text-brand" /> Estimasi selesai: {ETA}
            </p>
            <Btn className="mt-4 w-full">Bayar DP &amp; Konfirmasi <ArrowRight size={14} /></Btn>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {PAYMENTS.map((p) => <span key={p} className="rounded-md border border-line bg-white px-2 py-1 text-[9px] font-bold">{p}</span>)}
            </div>
          </aside>
        </div>
      </Container>
    </section>
  )
}

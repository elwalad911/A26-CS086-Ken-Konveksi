import { useEffect, useState } from 'react'
import { ChevronDown, Check, Copy, MessageCircle, Minus, Plus, Upload } from 'lucide-react'
import { Container, Eyebrow, Heading } from './ui'
import { COLORS, DEFAULT_QTY, MATERIAL_INFO, MIN_ORDER, PRINT_OPTIONS, PRODUCTS, SIZES } from '../data'
import { estimate, rupiah, span, waLink } from '../lib/estimate'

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

export default function Simulator({ productId, onProduct }) {
  const product = PRODUCTS.find((p) => p.id === productId)
  const [printIdx, setPrintIdx] = useState(1)
  const [color, setColor] = useState('Hitam')
  const [file, setFile] = useState('')
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(DEFAULT_QTY)
  const [copied, setCopied] = useState(false)

  const print = PRINT_OPTIONS[printIdx]
  const est = estimate(product, print, qty)
  const tooFew = est.total < MIN_ORDER
  const bump = (s, d) => setQty((q) => ({ ...q, [s]: Math.max(0, q[s] + d) }))

  useEffect(() => { if (copied) { const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t) } }, [copied])

  const message = [
    'Halo Owner Ken Konveksi, saya ingin pesan:',
    `Produk: ${product.name} (${product.id})`,
    `Bahan: ${product.material}`,
    `Sablon/bordir: ${print.short}`,
    `Warna: ${color}`,
    `Ukuran: ${SIZES.filter((s) => qty[s]).map((s) => `${s} ${qty[s]}`).join(', ') || '-'}`,
    `Total: ${est.total} pcs`,
    est.contact ? 'Estimasi: mohon dihitungkan' : `Estimasi: ${span(est.totalMin, est.totalMax)} (perkiraan)`,
    file && `File desain: ${file} (akan saya lampirkan di chat)`,
    note && `Catatan: ${note}`,
  ].filter(Boolean).join('\n')

  const copy = async () => {
    try { await navigator.clipboard.writeText(message); setCopied(true) } catch { window.prompt('Salin pesan ini:', message) }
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
              <label><Label>Produk *</Label>
                <Select value={productId} onChange={onProduct}>
                  {PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
                </Select>
              </label>
              <label><Label>Bahan *</Label>
                <Select value={product.material} onChange={() => {}}><option>{product.material}</option></Select>
              </label>
            </div>
            <p className="-mt-3 max-w-[420px] text-[11px] leading-relaxed text-muted">{MATERIAL_INFO[product.material]}</p>

            <div className="grid gap-6 sm:grid-cols-2">
              <label><Label>Sablon / bordir</Label>
                <Select value={printIdx} onChange={(v) => setPrintIdx(Number(v))}>
                  {PRINT_OPTIONS.map((o, i) => <option key={o.label} value={i}>{o.label}{o.extra ? `  (+${rupiah(o.extra)})` : ''}</option>)}
                </Select>
              </label>
              <label className="relative block"><Label>File desain (opsional)</Label>
                <input type="file" accept="image/*,.pdf,.ai,.cdr" className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => setFile(e.target.files[0]?.name || '')} />
                <div className="mt-2 flex items-center justify-between border-b border-ink py-2 text-[13px]">
                  <span className={`truncate ${file ? '' : 'text-subtle'}`}>{file || 'Pilih file…'}</span><Upload size={13} />
                </div>
              </label>
            </div>

            <div>
              <Label>Warna</Label>
              <div className="mt-3 flex items-center gap-2">
                {COLORS.map((c) => (
                  <button key={c.name} aria-label={c.name} aria-pressed={color === c.name} onClick={() => setColor(c.name)}
                    className={`h-7 w-7 cursor-pointer border p-0.5 ${color === c.name ? 'border-ink' : 'border-rule'}`}>
                    <span className="block h-full w-full" style={{ background: c.hex }} />
                  </button>
                ))}
                <span className="ml-1 text-[11px] text-muted">{color}</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between"><Label>Jumlah per ukuran *</Label><span className="font-mono text-[10px]">Total {est.total} pcs</span></div>
              <div className="mt-3 grid grid-cols-5 border border-ink">
                {SIZES.map((s, i) => (
                  <div key={s} className={`p-3 text-center ${i ? 'border-l border-ink' : ''} ${qty[s] ? 'bg-rule/60' : ''}`}>
                    <p className="font-mono text-[9px]">{s}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <button aria-label={`Kurangi ${s}`} onClick={() => bump(s, -1)} className="cursor-pointer text-muted hover:text-ink"><Minus size={12} /></button>
                      <span className="text-[15px] tabular-nums">{qty[s]}</span>
                      <button aria-label={`Tambah ${s}`} onClick={() => bump(s, 1)} className="cursor-pointer text-muted hover:text-ink"><Plus size={12} /></button>
                    </div>
                  </div>
                ))}
              </div>
              {tooFew && <p className="mt-2 text-[11px] font-medium">Minimal order {MIN_ORDER} pcs — tambah jumlah untuk melanjutkan.</p>}
            </div>

            <label className="block"><Label>Catatan (opsional)</Label>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Bordir nama di dada kanan, dibutuhkan sebelum 20 Des"
                className="mt-2 w-full border-b border-ink bg-transparent py-2 text-[13px] outline-none placeholder:text-subtle" />
            </label>
          </div>

          {/* Ringkasan */}
          <aside className="bg-night p-8 text-white">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/50">Ringkasan estimasi</p>
            <dl className="mt-5 space-y-3 text-[11px]">
              {[
                [`${product.name} × ${est.total} pcs`, product.material],
                [print.short, print.extra ? `+${rupiah(print.extra)} /pcs` : 'Rp 0'],
                est.tier && [`Potongan jumlah (${est.tier.min}–${est.tier.max} pcs)`, `${est.pct}%`],
                !est.contact && ['Estimasi per pcs', span(est.perMin, est.perMax)],
              ].filter(Boolean).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-white/60">{k}</dt><dd className="font-mono">{v}</dd></div>
              ))}
            </dl>
            <hr className="my-5 border-white/15" />
            <p className="text-[11px] text-white/60">Estimasi total</p>
            {est.contact ? (
              <p className="mt-2 font-serif text-[32px] leading-tight">Hubungi Owner</p>
            ) : (
              <p className="mt-2 font-serif text-[36px] leading-[1.05]">
                {est.totalMin === est.totalMax ? rupiah(est.totalMin) : <>{rupiah(est.totalMin)} –<br />{rupiah(est.totalMax)}</>}
              </p>
            )}
            <div className="mt-5 flex justify-between text-[11px]"><span className="text-white/60">Estimasi pengerjaan</span><span className="font-mono">{est.lead}</span></div>
            <p className="mt-5 border border-white/20 p-3 text-[10px] leading-relaxed text-white/60">
              Perkiraan, bukan penawaran final. Harga final, DP, dan ongkir dikonfirmasi Owner melalui WhatsApp.
            </p>
            <a href={tooFew ? undefined : waLink(message)} target="_blank" rel="noreferrer" aria-disabled={tooFew}
              className={`mt-5 flex items-center justify-center gap-2 bg-surface px-5 py-3 text-[12px] font-bold text-ink transition ${tooFew ? 'pointer-events-none opacity-40' : 'hover:bg-white'}`}>
              <MessageCircle size={14} /> Kirim ke WhatsApp
            </a>
            <button onClick={copy} className="mx-auto mt-4 flex cursor-pointer items-center gap-1.5 text-[11px] underline underline-offset-4 hover:text-white/70">
              {copied ? <><Check size={12} /> Tersalin</> : <><Copy size={12} /> Salin pesan saja</>}
            </button>
          </aside>
        </div>
      </Container>
    </section>
  )
}

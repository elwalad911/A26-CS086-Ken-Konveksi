import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, Copy, Download, Eye, Loader2, MessageCircle, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { Btn, Drawer, Empty, Field, IconBtn, Notice, PageHeader, Spinner, StatusPill, statusClass, useToast } from '../components/ui'
import { useCatalog } from '../context/CatalogContext'
import { createOrder, deleteOrder, estimateOrder, fetchOrders, updateOrder } from '../lib/api'
import { getFallbackDiscountTier } from '../data/fallbackCatalog'
import { STATUSES, statusLabel } from '../lib/config'
import { downloadText, fmtDate, fmtDateTime, rupiah, waLink } from '../lib/format'

function mapOrder(o) {
  return {
    dbId: o.id,
    id: o.order_code || String(o.id),
    customer: o.customer_name ?? '',
    organization: o.organization_name ?? '',
    phone: o.phone ?? '',
    productSlug: o.product_slug ?? '',
    productName: o.product_name ?? '',
    fabricCode: o.fabric_code ?? '',
    fabricName: o.fabric_name ?? '',
    qty: Number(o.qty ?? 1),
    sizes: o.sizes ?? '',
    note: o.note ?? '',
    total: Number(o.total ?? 0),
    dp: Number(o.dp ?? 0),
    quoteSource: o.quote_source ?? 'server',
    formattedMessage: o.formatted_message ?? '',
    status: o.status || 'menunggu',
    history: Array.isArray(o.history) ? o.history : [],
    createdAt: o.created_at || new Date().toISOString(),
    updatedAt: o.updated_at || o.created_at || new Date().toISOString(),
  }
}

function StatusSelect({ order, onChange, disabled }) {
  return (
    <span className="relative inline-block">
      <select
        value={order.status}
        disabled={disabled}
        onChange={(e) => onChange(order, e.target.value)}
        aria-label={`Ubah status ${order.id}`}
        className={`cursor-pointer appearance-none border bg-surface py-1.5 pl-2.5 pr-7 font-mono text-[10px] uppercase tracking-[0.08em] outline-none disabled:opacity-50 ${statusClass(order.status)}`}
      >
        {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
    </span>
  )
}

/* Hitungan lokal sementara bila backend offline (server tetap sumber harga). */
function localQuote(product, fabricCode, qty, printMethods) {
  const unit = Number(product?.fabric_prices?.[fabricCode] || product?.price?.[0] || 0)
  const print = Number(printMethods[product?.default_print_method]?.pricePerUnit || 0)
  const gross = (unit + print) * qty
  const tier = getFallbackDiscountTier(qty)
  const totalPrice = Math.round(gross * (1 - tier.discountPercent / 100))
  return { totalPrice, discountPercent: tier.discountPercent, dpAmount: Math.round(totalPrice / 2), offline: true }
}

function OrderForm({ onClose, onSaved }) {
  const toast = useToast()
  const { products, fabricByCode, printMethods, status } = useCatalog()
  const [f, setF] = useState({ customer: '', organization: '', phone: '', slug: products[0]?.slug || '', fabric: '', qty: 24, sizes: '', note: '' })
  const [quote, setQuote] = useState(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))
  const product = products.find((p) => p.slug === f.slug)

  useEffect(() => {
    if (product && !product.compatible_fabrics.includes(f.fabric)) {
      setF((s) => ({ ...s, fabric: product.compatible_fabrics[0] || '' }))
    }
  }, [product?.slug]) // eslint-disable-line react-hooks/exhaustive-deps

  // Estimasi dari server (pricingService), sama seperti Simulator di website.
  useEffect(() => {
    const qty = Number(f.qty)
    if (!product || !f.fabric || qty < 1) {
      setQuote(null)
      return undefined
    }
    let cancelled = false
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const data = await estimateOrder({
          customer_name: f.customer.trim() || 'Pelanggan',
          organization_name: f.organization.trim() || undefined,
          product_slug: product.slug,
          fabric_code: f.fabric,
          quantity: qty,
          notes: f.note.trim() || undefined,
        })
        if (!cancelled) setQuote({ ...data.quote, formatted_message: data.formatted_message, offline: false })
      } catch {
        if (!cancelled) setQuote(localQuote(product, f.fabric, qty, printMethods))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 450)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [product, f.fabric, f.qty, f.customer, f.organization, f.note, printMethods])

  const submit = async (e) => {
    e.preventDefault()
    if (!f.customer.trim() || !f.phone.trim() || !product || !f.fabric) {
      return toast('Lengkapi nama, WhatsApp, produk, dan bahan')
    }
    setSaving(true)
    try {
      const created = await createOrder({
        customer_name: f.customer.trim(),
        organization_name: f.organization.trim(),
        phone: f.phone.trim(),
        product_slug: product.slug,
        product_name: product.name,
        fabric_code: f.fabric,
        fabric_name: fabricByCode[f.fabric]?.name || f.fabric,
        qty: Number(f.qty),
        sizes: f.sizes.trim(),
        note: f.note.trim(),
        total: quote?.totalPrice || 0,
        dp: quote?.dpAmount || 0,
        quote_source: quote?.offline ? 'lokal' : 'server',
        formatted_message: quote?.formatted_message || '',
        status: 'menunggu',
      })
      toast(`Pesanan ${created?.order_code || ''} dicatat`)
      await onSaved()
      onClose()
    } catch (err) {
      toast(err.message || 'Gagal mencatat pesanan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <p className="text-[13px] text-muted">Untuk pesanan dari WhatsApp atau datang langsung. Data disimpan ke database backend melalui REST API.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama pemesan"><input className="field" value={f.customer} onChange={set('customer')} /></Field>
        <Field label="Instansi / komunitas"><input className="field" value={f.organization} onChange={set('organization')} placeholder="Opsional" /></Field>
      </div>
      <Field label="No. WhatsApp"><input className="field" type="tel" placeholder="08xxxxxxxxxx" value={f.phone} onChange={set('phone')} /></Field>
      <Field label="Produk">
        <select className="field" value={f.slug} onChange={set('slug')}>
          {products.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <Field label="Bahan">
          <select className="field" value={f.fabric} onChange={set('fabric')}>
            {(product?.compatible_fabrics || []).map((code) => (
              <option key={code} value={code}>{fabricByCode[code]?.name || code}</option>
            ))}
          </select>
        </Field>
        <Field label="Jumlah (pcs)"><input className="field" type="number" min="1" value={f.qty} onChange={set('qty')} /></Field>
      </div>
      {product && Number(f.qty) < product.min_order && (
        <Notice tone="warn">Di bawah MOQ {product.name} ({product.min_order} pcs). Harga bisa berubah setelah konfirmasi Owner.</Notice>
      )}
      <Field label="Rincian ukuran"><input className="field" placeholder="contoh: M:10, L:8, XL:6" value={f.sizes} onChange={set('sizes')} /></Field>
      <Field label="Catatan"><textarea className="field min-h-[80px]" placeholder="Sablon, bordir, tenggat, dll." value={f.note} onChange={set('note')} /></Field>

      <div className="border border-ink bg-paper p-4">
        <div className="flex items-center justify-between">
          <span className="mono-label">Estimasi {quote?.offline ? '(hitungan lokal)' : 'server'}</span>
          {loading && <Spinner size={16} />}
        </div>
        <div className="mt-2 font-serif text-3xl">{quote ? rupiah(quote.totalPrice) : '—'}</div>
        {quote && (
          <div className="mt-1 text-[12px] text-muted">
            DP 50%: {rupiah(quote.dpAmount)}{quote.discountPercent ? ` · diskon ${quote.discountPercent}%` : ''}
            {quote.estimatedDaysMin ? ` · ${quote.estimatedDaysMin}–${quote.estimatedDaysMax} hari kerja` : ''}
          </div>
        )}
        {status === 'offline' && <p className="mt-2 text-[11px] text-warn">Backend offline: angka ini sementara, cek ulang saat server aktif.</p>}
      </div>

      <Btn type="submit" disabled={saving}>
        {saving && <Loader2 size={14} className="animate-spin" />}
        {saving ? 'Menyimpan…' : 'Simpan pesanan'}
      </Btn>
    </form>
  )
}

function OrderDetail({ order, onClose, onSaved }) {
  const toast = useToast()
  const [customer, setCustomer] = useState(order.customer)
  const [organization, setOrganization] = useState(order.organization)
  const [phone, setPhone] = useState(order.phone)
  const [qty, setQty] = useState(order.qty)
  const [sizes, setSizes] = useState(order.sizes)
  const [note, setNote] = useState(order.note)
  const [status, setStatus] = useState(order.status)
  const [total, setTotal] = useState(order.total || '')
  const [dp, setDp] = useState(order.dp || '')
  const [saving, setSaving] = useState(false)

  const target = order.dbId ?? order.id

  const save = async () => {
    if (!customer.trim() || !phone.trim() || Number(qty) < 1) {
      return toast('Nama pemesan, WhatsApp, dan jumlah wajib diisi')
    }
    setSaving(true)
    try {
      await updateOrder(target, {
        customer_name: customer.trim(),
        organization_name: organization.trim(),
        phone: phone.trim(),
        qty: Number(qty),
        sizes: sizes.trim(),
        note: note.trim(),
        status,
        total: total === '' ? 0 : Number(total),
        dp: dp === '' ? 0 : Number(dp),
      })
      toast('Catatan pesanan diperbarui')
      await onSaved()
      onClose()
    } catch (err) {
      toast(err.message || 'Gagal memperbarui catatan pesanan')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Hapus catatan pesanan ${order.id}?`)) return
    setSaving(true)
    try {
      await deleteOrder(target)
      toast('Catatan pesanan dihapus')
      await onSaved()
      onClose()
    } catch (err) {
      toast(err.message || 'Gagal menghapus catatan pesanan')
    } finally {
      setSaving(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.formattedMessage)
      toast('Pesan disalin')
    } catch {
      toast('Gagal menyalin')
    }
  }

  return (
    <>
      <div><StatusPill status={order.status} /></div>
      <dl className="grid grid-cols-[7em_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-y border-rule py-3 text-[13px]">
        <dt className="text-muted">Tanggal</dt><dd className="font-medium">{fmtDateTime(order.createdAt)}</dd>
        <dt className="text-muted">Produk</dt><dd className="font-medium">{order.productName}</dd>
        <dt className="text-muted">Bahan</dt><dd className="font-medium">{order.fabricName}</dd>
        <dt className="text-muted">Sumber harga</dt><dd className="font-medium uppercase font-mono text-[11px]">{order.quoteSource}</dd>
      </dl>

      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama pemesan">
            <input className="field" value={customer} onChange={(e) => setCustomer(e.target.value)} />
          </Field>
          <Field label="Instansi / komunitas">
            <input className="field" value={organization} onChange={(e) => setOrganization(e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
          <Field label="WhatsApp">
            <input className="field" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field label="Jumlah (pcs)">
            <input className="field" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
        </div>
        <Field label="Rincian ukuran">
          <input className="field" value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="contoh: M:10, L:8, XL:6" />
        </Field>
        <Field label="Catatan pesanan">
          <textarea className="field min-h-[84px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Sablon, bordir, tenggat, revisi, dll." />
        </Field>
        <Field label="Status pesanan">
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Total final (Rp)">
            <input type="number" min="0" step="500" className="field font-mono" value={total} onChange={(e) => setTotal(e.target.value)} />
          </Field>
          <Field label="DP dibayar (Rp)">
            <input type="number" min="0" step="500" className="field font-mono" value={dp} onChange={(e) => setDp(e.target.value)} />
          </Field>
        </div>
      </div>

      <div>
        <span className="mono-label">Riwayat status</span>
        <ol className="mt-3 grid gap-3 border-l border-ink pl-4">
          {(order.history || []).map((h, i) => (
            <li key={i} className="relative text-[13px]">
              <span className="absolute -left-[21px] top-1.5 size-2 bg-ink" />
              <b>{statusLabel(h.status)}</b> · <span className="text-muted">{fmtDateTime(h.at)}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap gap-2.5 border-t border-ink pt-5">
        <Btn onClick={save} disabled={saving}>
          {saving && <Loader2 size={14} className="animate-spin" />}
          Simpan perubahan
        </Btn>
        <Btn
          as="a"
          variant="outline"
          target="_blank"
          rel="noopener"
          href={waLink(phone, `Halo ${customer}, update pesanan ${order.id} di Ken Konveksi: ${statusLabel(status)}.`)}
        >
          <MessageCircle size={14} /> Kirim update
        </Btn>
        {order.formattedMessage && <Btn variant="outline" onClick={copy}><Copy size={14} /> Salin rincian</Btn>}
        <Btn variant="danger" disabled={saving} onClick={remove}><Trash2 size={14} /> Hapus</Btn>
      </div>
    </>
  )
}

export default function OrdersPage({ params }) {
  const { status: apiStatus } = useCatalog()
  const toast = useToast()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState(params.get('status') || 'semua')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('new')
  const [detailId, setDetailId] = useState(null)
  const [creating, setCreating] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchOrders()
      setOrders(data.map(mapOrder))
    } catch (err) {
      setError(err.message || 'Gagal memuat catatan pesanan dari backend.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const count = (k) => (k === 'semua' ? orders.length : orders.filter((o) => o.status === k).length)
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return orders
      .filter((o) =>
        (tab === 'semua' || o.status === tab) &&
        (!s || [o.id, o.customer, o.organization, o.productName, o.phone, o.note].join(' ').toLowerCase().includes(s)))
      .sort((a, b) =>
        sort === 'old'
          ? a.createdAt.localeCompare(b.createdAt)
          : sort === 'big'
            ? (b.total || 0) - (a.total || 0)
            : b.createdAt.localeCompare(a.createdAt))
  }, [orders, tab, q, sort])

  const setStatus = async (order, nextStatus) => {
    if (!order || order.status === nextStatus) return
    const target = order.dbId ?? order.id
    setUpdatingId(target)
    try {
      const updated = await updateOrder(target, { status: nextStatus })
      setOrders((prev) => prev.map((item) => ((item.dbId ?? item.id) === target ? mapOrder(updated) : item)))
      toast(`${order.id} → ${statusLabel(nextStatus)}`)
    } catch (err) {
      toast(err.message || 'Gagal mengubah status pesanan')
    } finally {
      setUpdatingId(null)
    }
  }

  const exportCsv = () => {
    const head = ['ID', 'Tanggal', 'Pemesan', 'Instansi', 'WhatsApp', 'Produk', 'Bahan', 'Jumlah', 'Ukuran', 'Total', 'DP', 'Status', 'Catatan']
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [
      head,
      ...orders.map((o) => [o.id, o.createdAt.slice(0, 10), o.customer, o.organization, o.phone, o.productName, o.fabricName, o.qty, o.sizes, o.total, o.dp, statusLabel(o.status), o.note]),
    ].map((r) => r.map(cell).join(',')).join('\n')
    downloadText(`pesanan-ken-${new Date().toLocaleDateString('sv')}.csv`, '\uFEFF' + csv, 'text/csv')
  }

  const detail = detailId && orders.find((o) => o.id === detailId)

  return (
    <>
      <PageHeader title="Pesanan" desc="Kelola catatan pesanan langsung di database backend. Estimasi harga memakai endpoint POST /orders/estimate yang sama dengan website.">
        <Btn variant="outline" onClick={loadOrders}><RefreshCw size={14} /> Muat ulang</Btn>
        <Btn variant="outline" onClick={exportCsv} disabled={!orders.length}><Download size={14} /> Ekspor CSV</Btn>
        <Btn onClick={() => setCreating(true)} disabled={apiStatus === 'loading'}><Plus size={14} /> Catat pesanan</Btn>
      </PageHeader>

      {error && (
        <Notice tone="warn" className="mb-5">
          {error}
        </Notice>
      )}

      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {[{ key: 'semua', label: 'Semua' }, ...STATUSES].map((s) => (
          <button
            key={s.key}
            role="tab"
            aria-selected={tab === s.key}
            onClick={() => setTab(s.key)}
            className={`inline-flex cursor-pointer items-center gap-2 border border-ink px-4 py-2.5 text-[12px] font-medium transition ${tab === s.key ? 'bg-ink text-surface' : 'bg-surface hover:bg-white'}`}
          >
            {s.label}
            <span className={`px-1.5 font-mono text-[10px] ${tab === s.key ? 'bg-white/20' : 'bg-rule'}`}>{count(s.key)}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <label className="relative flex-[1_1_260px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" className="field pl-10" placeholder="Cari nama, instansi, ID, produk, atau catatan…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pesanan" />
        </label>
        <select className="field w-auto min-w-[170px]" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan">
          <option value="new">Terbaru dulu</option>
          <option value="old">Terlama dulu</option>
          <option value="big">Total terbesar</option>
        </select>
      </div>

      {loading ? (
        <div className="card grid min-h-[200px] place-items-center"><Spinner /></div>
      ) : rows.length ? (
        <div className="card overflow-hidden">
          <table className="hidden w-full border-collapse md:table">
            <thead>
              <tr className="border-b border-ink text-left">
                {['Pesanan', 'Pemesan', 'Produk', 'Total', 'Status', ''].map((h) => (
                  <th key={h} className={`mono-label px-4 py-3 font-medium ${h === 'Total' ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map((o) => (
                <tr key={o.id} className="hover:bg-paper">
                  <td className="px-4 py-3.5"><b className="font-mono text-[12px]">{o.id}</b><div className="text-[12px] text-muted">{fmtDate(o.createdAt)}</div></td>
                  <td className="px-4 py-3.5"><b className="text-[14px]">{o.customer}</b><div className="text-[12px] text-muted">{o.organization || o.phone}</div></td>
                  <td className="px-4 py-3.5 text-[13px]">{o.productName}<div className="text-[12px] text-muted">{o.fabricName} · {o.qty} pcs</div></td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-[13px]">{o.total ? rupiah(o.total) : '—'}</td>
                  <td className="px-4 py-3.5"><StatusSelect order={o} disabled={updatingId === (o.dbId ?? o.id)} onChange={setStatus} /></td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <IconBtn onClick={() => window.open(waLink(o.phone, `Halo ${o.customer}, terkait pesanan ${o.id} di Ken Konveksi…`), '_blank', 'noopener')} aria-label="Chat WhatsApp" title="Chat WhatsApp"><MessageCircle size={15} /></IconBtn>
                      <IconBtn onClick={() => setDetailId(o.id)} aria-label="Lihat dan edit detail" title="Detail & Edit"><Eye size={15} /></IconBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="divide-y divide-rule md:hidden">
            {rows.map((o) => (
              <div key={o.id} className="grid gap-2.5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><b className="text-[14px]">{o.customer}</b><div className="font-mono text-[10px] text-muted">{o.id} · {fmtDate(o.createdAt)}</div></div>
                  <b className="whitespace-nowrap font-mono text-[13px]">{o.total ? rupiah(o.total) : '—'}</b>
                </div>
                <div className="text-[13px]">{o.productName} <span className="text-muted">· {o.qty} pcs</span></div>
                <div className="flex items-center justify-between gap-2">
                  <StatusSelect order={o} disabled={updatingId === (o.dbId ?? o.id)} onChange={setStatus} />
                  <IconBtn onClick={() => setDetailId(o.id)} aria-label="Lihat detail"><Eye size={15} /></IconBtn>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="card">
          <Empty
            title={q ? 'Tidak ada yang cocok' : 'Belum ada pesanan'}
            text={q ? 'Coba kata kunci lain.' : 'Catat pesanan yang masuk lewat WhatsApp dengan tombol "Catat pesanan".'}
          />
        </div>
      )}

      <Drawer open={!!detail} onClose={() => setDetailId(null)} eyebrow={detail?.id} title={detail?.customer}>
        {detail && <OrderDetail key={detail.id} order={detail} onClose={() => setDetailId(null)} onSaved={loadOrders} />}
      </Drawer>
      <Drawer open={creating} onClose={() => setCreating(false)} eyebrow="Pesanan manual" title="Catat pesanan">
        <OrderForm onClose={() => setCreating(false)} onSaved={loadOrders} />
      </Drawer>
    </>
  )
}

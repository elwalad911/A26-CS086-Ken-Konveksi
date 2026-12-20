import { useState } from 'react'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { Btn, Doodle, Empty, Eyebrow, Heading, Notice, PageHeader, Spinner, StatusPill } from '../components/ui'
import { Link } from '../lib/router'
import { useCollection } from '../lib/store'
import { useAuth } from '../lib/auth'
import { useCatalog } from '../context/CatalogContext'
import { CONFIG, STATUSES } from '../lib/config'
import { fmtDate, rupiah } from '../lib/format'

function Stat({ to, dark, label, value, sub, small }) {
  const cls = `grid gap-2 border border-ink p-5 transition ${dark ? 'bg-night text-surface' : 'bg-surface'} ${
    to ? 'hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#222]' : ''
  }`
  const inner = (
    <>
      <span className={dark ? 'font-mono text-[11px] uppercase tracking-[0.12em] text-white/70' : 'mono-label'}>{label}</span>
      <span className={`font-serif leading-none tabular-nums ${small ? 'text-[clamp(28px,2.6vw,36px)]' : 'text-[clamp(38px,3.4vw,48px)]'}`}>{value}</span>
      <span className={`text-[12px] ${dark ? 'text-white/70' : 'text-muted'}`}>{sub}</span>
    </>
  )
  return to ? <Link to={to} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>
}

export default function DashboardPage() {
  const orders = useCollection('orders')
  const drafts = useCollection('drafts')
  const { user } = useAuth()
  const { products, fabrics, status, error, health, reload } = useCatalog()
  const [frameLoaded, setFrameLoaded] = useState(false)

  const count = (k) => orders.filter((o) => o.status === k).length
  const revenue = orders
    .filter((o) => ['diproses', 'dikirim', 'selesai'].includes(o.status))
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0)
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
  const max = Math.max(1, ...STATUSES.map((s) => count(s.key)))

  return (
    <>
      <PageHeader title="Dashboard" />

      {/* Banner gelap ala section website */}
      <section className="relative mb-6 overflow-hidden border border-ink bg-gradient-to-r from-night via-night-2 to-muted px-8 py-8 text-surface">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">Ringkasan</p>
        <Heading size="text-[clamp(28px,3vw,40px)]" className="mt-2 max-w-[26ch]">
          Halo, {user?.name || 'Admin'}. <em>Ini kabar</em> Ken Konveksi hari ini.
        </Heading>
        <p className="mt-3 max-w-[56ch] text-[14px] text-white/80">
          {orders.length} pesanan lokal tercatat · {count('menunggu')} menunggu pembayaran · {products.length} produk {status === 'offline' ? 'snapshot offline' : 'katalog server'} · {fabrics.length} jenis bahan.
        </p>
        <Doodle dark size={120} className="right-10 top-4 hidden rotate-[-8deg] md:block" />
        <Doodle dark size={84} className="bottom-2 right-44 hidden rotate-[10deg] md:block" />
      </section>

      <Notice className="mb-6">
        <b className="text-ink">Sumber data:</b> pesanan, status, dan total penjualan dihitung dari penyimpanan lokal browser admin ini (localStorage), belum tersinkron ke backend. Jumlah produk dan bahan mengikuti katalog backend{status === 'offline' ? ' (snapshot offline)' : ''}.
      </Notice>

      {status === 'offline' && (
        <Notice tone="warn" className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span>Backend tidak terhubung ({error}). Katalog memakai snapshot offline. Jalankan <code>cd backend &amp;&amp; npm run dev</code>.</span>
          <Btn size="sm" variant="outline" onClick={reload}><RefreshCw size={13} />Coba lagi</Btn>
        </Notice>
      )}

      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat to="/orders" dark label="Total pesanan" value={orders.length} sub="Semua status" />
        <Stat to="/orders?status=menunggu" label="Menunggu pembayaran" value={count('menunggu')} sub="Perlu konfirmasi DP" />
        <Stat to="/orders?status=diproses" label="Diproses" value={count('diproses')} sub="Sedang dijahit" />
        <Stat label="Total penjualan" value={rupiah(revenue)} sub="Diproses, dikirim & selesai" small />
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="card">
          <div className="flex items-center justify-between gap-3 border-b border-ink px-5 py-4">
            <div>
              <Eyebrow>Terbaru · Data lokal</Eyebrow>
              <Heading size="text-2xl" className="mt-1">Pesanan terbaru</Heading>
            </div>
            <Btn as={Link} to="/orders" variant="outline" size="sm">Lihat semua <ArrowRight size={13} /></Btn>
          </div>
          {recent.length ? (
            <div className="divide-y divide-rule">
              {recent.map((o) => (
                <Link key={o.id} to={`/orders?status=${o.status}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 hover:bg-paper">
                  <div>
                    <b className="text-[14px]">{o.customer}</b>
                    <div className="text-[12px] text-muted">{o.productName} · {o.qty} pcs</div>
                    <div className="font-mono text-[11px] text-muted">{o.id} · {fmtDate(o.createdAt)}</div>
                  </div>
                  <div className="grid justify-items-end gap-1.5">
                    <b className="whitespace-nowrap font-mono text-[13px]">{o.total ? rupiah(o.total) : '—'}</b>
                    <StatusPill status={o.status} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty title="Belum ada pesanan" text="Catat pesanan yang masuk dari WhatsApp lewat menu Pesanan." />
          )}
        </section>

        <div className="grid gap-6">
          <section className="card p-5">
            <Eyebrow>Status · Data lokal</Eyebrow>
            <Heading size="text-2xl" className="mb-4 mt-1">Alur pesanan</Heading>
            <div className="grid gap-3">
              {STATUSES.map((s) => (
                <div key={s.key} className="grid grid-cols-[10em_minmax(0,1fr)_2em] items-center gap-3 text-[13px]">
                  <span>{s.label}</span>
                  <span className="h-2 bg-rule">
                    <i className={`block h-full ${s.key === 'dibatalkan' ? 'bg-bad' : 'bg-ink'}`} style={{ width: `${(count(s.key) / max) * 100}%` }} />
                  </span>
                  <b className="text-right font-mono text-[12px]">{count(s.key)}</b>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <Eyebrow>Sistem</Eyebrow>
            <Heading size="text-2xl" className="mb-3 mt-1">Status backend</Heading>
            <dl className="grid grid-cols-[9em_minmax(0,1fr)] gap-y-2 text-[13px]">
              <dt className="text-muted">API</dt>
              <dd className={status === 'online' ? 'text-ok' : status === 'offline' ? 'text-bad' : ''}>
                {status === 'online' ? 'Terhubung' : status === 'offline' ? 'Offline' : 'Memeriksa…'}
              </dd>
              {health?.version && (<><dt className="text-muted">Versi</dt><dd>{health.version}</dd></>)}
              {health?.environment && (<><dt className="text-muted">Lingkungan</dt><dd>{health.environment}</dd></>)}
              <dt className="text-muted">Draft produk</dt>
              <dd>{drafts.length} belum masuk katalog server</dd>
            </dl>
          </section>
        </div>
      </div>

      <section className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink px-5 py-4">
          <div>
            <Eyebrow>Analitik · Streamlit</Eyebrow>
            <Heading size="text-2xl" className="mt-1">Analisis usaha</Heading>
          </div>
          <Btn as={Link} to="/analytics" size="sm">Buka layar penuh <ArrowRight size={13} /></Btn>
        </div>
        <div className="relative bg-white">
          {!frameLoaded && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center bg-surface">
              <Spinner />
            </div>
          )}
          <iframe
            src={CONFIG.streamlitUrl}
            title="Analisis Usaha Ken Konveksi (Streamlit)"
            loading="lazy"
            onLoad={() => setFrameLoaded(true)}
            className="block h-[460px] w-full border-0 sm:h-[520px]"
          />
        </div>
        <p className="border-t border-rule px-5 py-3 text-[12px] text-muted">
          Catatan: dashboard Streamlit memakai dataset analitik tersendiri, terpisah dari data pesanan, draft, atau Portofolio yang tersimpan di database backend. Embed bisa digulir langsung; jika terasa sempit atau lambat dimuat, gunakan tombol "Buka layar penuh".
        </p>
      </section>
    </>
  )
}

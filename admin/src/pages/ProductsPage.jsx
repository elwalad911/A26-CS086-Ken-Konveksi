import { useState } from 'react'
import { Code2, ExternalLink, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { Btn, Empty, IconBtn, Notice, PageHeader, SafeImage, useToast } from '../components/ui'
import { Link } from '../lib/router'
import { useCollection, store } from '../lib/store'
import { useCatalog } from '../context/CatalogContext'
import { CATEGORY_LABELS, resolveCategoryImage } from '../data/fallbackCatalog'
import { CONFIG } from '../lib/config'
import { rupiah } from '../lib/format'
import { draftToCatalogSnippet } from '../lib/catalogExport'

const priceText = (price) =>
  !price ? 'Hubungi Owner' : price[0] === price[1] ? `${rupiah(price[0])} / pcs` : `${rupiah(price[0])} – ${rupiah(price[1])}`

function ProductCard({ p, badge, children }) {
  return (
    <article className="flex flex-col border border-ink bg-surface">
      <div className="relative aspect-[4/3] overflow-hidden bg-rule">
        <SafeImage src={p.img} alt={p.name} className="h-full w-full object-cover" />
        <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[11px] uppercase text-muted">{p.cat}</span>
        {badge && <span className="absolute right-2 top-2 bg-ink px-1.5 py-0.5 font-mono text-[11px] uppercase text-surface">{badge}</span>}
      </div>
      <div className="grid flex-1 content-start gap-1 border-t border-ink p-3">
        <h3 className="text-[13px] font-bold leading-snug">{p.name}</h3>
        <p className="font-mono text-[11px]">{priceText(p.price)}</p>
        <p className="text-[11px] text-muted">MOQ {p.min_order} pcs · {p.compatible_fabrics.length} bahan · {p.estimated_days_min}–{p.estimated_days_max} hari</p>
      </div>
      <div className="flex gap-2 border-t border-ink p-3">{children}</div>
    </article>
  )
}

export default function ProductsPage() {
  const { products, status, error, reload } = useCatalog()
  const drafts = useCollection('drafts')
  const toast = useToast()
  const [tab, setTab] = useState('server')
  const [cat, setCat] = useState('semua')
  const [q, setQ] = useState('')

  const draftCards = drafts.map((d) => {
    const fabrics = Array.isArray(d.compatible_fabrics) ? d.compatible_fabrics : []
    const fabricPrices = d.fabric_prices && typeof d.fabric_prices === 'object' ? d.fabric_prices : {}
    const prices = fabrics.map((c) => Number(fabricPrices[c] || 0)).filter((n) => n > 0)
    const label = CATEGORY_LABELS[d.category] ?? d.category
    return {
      ...d,
      aliases: Array.isArray(d.aliases) ? d.aliases : [],
      compatible_fabrics: fabrics,
      fabric_prices: fabricPrices,
      highlights: Array.isArray(d.highlights) ? d.highlights : [],
      cat: label,
      price: prices.length ? [Math.min(...prices), Math.max(...prices)] : null,
      img: d.image || resolveCategoryImage(label),
    }
  })

  const list = tab === 'server' ? products : draftCards
  const s = q.trim().toLowerCase()
  const rows = list.filter((p) => (cat === 'semua' || p.category === cat) && (!s || p.name.toLowerCase().includes(s)))

  const copyCode = async (d) => {
    try {
      await navigator.clipboard.writeText(draftToCatalogSnippet(d))
      toast('Kode katalog disalin')
    } catch {
      toast('Gagal menyalin')
    }
  }

  return (
    <>
      <PageHeader
        title="Produk"
        desc="Katalog resmi diambil dari backend (sumber data: backend/src/data/catalog.js). Produk baru dibuat sebagai draft, lalu diteruskan ke tim backend."
      >
        <Btn variant="outline" onClick={reload}><RefreshCw size={14} /> Muat ulang</Btn>
        <Btn as={Link} to="/products/new"><Plus size={14} /> Tambah produk</Btn>
      </PageHeader>

      <Notice className="mb-5">
        <b className="text-ink">Sumber data:</b> katalog server diambil dari backend. Draft produk tersimpan di localStorage browser admin ini dan belum tampil di website sampai kodenya ditempel ke backend.
      </Notice>

      {status === 'offline' && <Notice tone="warn" className="mb-5">Backend offline ({error}). Menampilkan snapshot katalog offline.</Notice>}

      <div className="mb-4 flex flex-wrap gap-2">
        {[['server', `Katalog server · ${products.length}`], ['draft', `Draft · ${drafts.length}`]].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`cursor-pointer border border-ink px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] ${tab === k ? 'bg-ink text-surface' : 'bg-surface hover:bg-white'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <label className="relative flex-[1_1_260px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" className="field pl-10" placeholder="Cari nama produk…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari produk" />
        </label>
        <select className="field w-auto min-w-[170px]" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori">
          <option value="semua">Semua kategori</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {tab === 'draft' && drafts.length > 0 && (
        <Notice className="mb-5">
          Draft belum tampil di website. Klik <b className="text-ink">ikon kode</b> untuk menyalin objek produk, lalu tempel ke array <code>PRODUCTS</code> di <code>backend/src/data/catalog.js</code> (tambahkan <code>id</code> berikutnya) dan jalankan <code>npm test</code>.
        </Notice>
      )}

      {rows.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {rows.map((p) =>
            tab === 'server' ? (
              <ProductCard key={p.slug} p={p} badge={p.is_featured ? 'Unggulan' : null}>
                {CONFIG.websiteUrl ? (
                  <Btn as="a" href={`${CONFIG.websiteUrl}/produk/${p.slug}`} target="_blank" rel="noopener" variant="outline" size="sm" className="flex-1">
                    <ExternalLink size={12} /> Lihat di web
                  </Btn>
                ) : (
                  <span
                    role="link"
                    aria-disabled="true"
                    title="Tautan website belum diatur. Isi VITE_WEBSITE_URL saat build admin."
                    className="inline-flex flex-1 cursor-not-allowed items-center justify-center gap-2 whitespace-nowrap border border-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted opacity-70"
                  >
                    <ExternalLink size={12} /> Lihat di web
                  </span>
                )}
              </ProductCard>
            ) : (
              <ProductCard key={p.id} p={p} badge="Draft">
                <Btn as={Link} to={`/products/edit?id=${encodeURIComponent(p.id)}`} variant="outline" size="sm" className="flex-1"><Pencil size={12} /> Edit</Btn>
                <IconBtn onClick={() => copyCode(p)} title="Salin kode katalog" aria-label="Salin kode katalog"><Code2 size={15} /></IconBtn>
                <IconBtn
                  onClick={() => {
                    if (confirm(`Hapus draft "${p.name}"?`)) {
                      store.remove('drafts', p.id)
                      toast('Draft dihapus')
                    }
                  }}
                  title="Hapus"
                  aria-label="Hapus draft"
                  className="hover:bg-bad! hover:text-white!"
                >
                  <Trash2 size={15} />
                </IconBtn>
              </ProductCard>
            ),
          )}
        </div>
      ) : (
        <div className="card">
          {tab === 'draft' && !drafts.length ? (
            <Empty title="Belum ada draft" text="Usulkan produk baru lewat Tambah Produk. Draft bisa diteruskan ke tim backend.">
              <Btn as={Link} to="/products/new" className="mt-3"><Plus size={14} /> Tambah produk</Btn>
            </Empty>
          ) : (
            <Empty title="Tidak ada yang cocok" text="Ubah kategori atau kata kunci." />
          )}
        </div>
      )}
    </>
  )
}

import { useState } from 'react'
import { ExternalLink, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { Btn, Empty, IconBtn, Notice, PageHeader, useToast } from '../components/ui'
import { Link } from '../lib/router'
import { deleteProduct } from '../lib/api'
import { useCatalog } from '../context/CatalogContext'
import { CATEGORY_LABELS } from '../data/fallbackCatalog'
import { CONFIG } from '../lib/config'
import { rupiah } from '../lib/format'

const priceText = (price) =>
  !price ? 'Hubungi Owner' : price[0] === price[1] ? `${rupiah(price[0])} / pcs` : `${rupiah(price[0])} – ${rupiah(price[1])}`

function ProductCard({ p, badge, children }) {
  return (
    <article className="flex flex-col border border-ink bg-surface">
      <div className="relative aspect-[4/3] overflow-hidden bg-rule">
        <img src={p.img} alt={p.name} className="h-full w-full object-cover" />
        <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[9px] uppercase text-muted">{p.cat}</span>
        {badge && <span className="absolute right-2 top-2 bg-ink px-1.5 py-0.5 font-mono text-[9px] uppercase text-surface">{badge}</span>}
      </div>
      <div className="grid flex-1 content-start gap-1 border-t border-ink p-3">
        <h3 className="text-[13px] font-bold leading-snug">{p.name}</h3>
        <p className="font-mono text-[11px]">{priceText(p.price)}</p>
        <p className="text-[11px] text-muted">
          MOQ {p.min_order} pcs · {p.compatible_fabrics.length} bahan · {p.estimated_days_min}–{p.estimated_days_max} hari
        </p>
      </div>
      <div className="flex gap-2 border-t border-ink p-3">{children}</div>
    </article>
  )
}

export default function ProductsPage() {
  const { products, status, error, reload } = useCatalog()
  const toast = useToast()
  const [cat, setCat] = useState('semua')
  const [q, setQ] = useState('')
  const [deletingKey, setDeletingKey] = useState(null)

  const s = q.trim().toLowerCase()
  const rows = products.filter(
    (p) =>
      (cat === 'semua' || p.category === cat) &&
      (!s || p.name.toLowerCase().includes(s) || p.slug.toLowerCase().includes(s)),
  )

  const handleDelete = async (p) => {
    const target = p.id ?? p.slug
    if (!confirm(`Hapus produk "${p.name}" dari katalog server? Tindakan ini tidak dapat dibatalkan.`)) return
    setDeletingKey(target)
    try {
      await deleteProduct(target)
      await reload()
      toast(`Produk "${p.name}" dihapus`)
    } catch (err) {
      toast(err.message || 'Gagal menghapus produk')
    } finally {
      setDeletingKey(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Produk"
        desc="Kelola katalog produk Ken Konveksi langsung dari database backend. Tambah, ubah, dan hapus produk tanpa perlu mengedit file manual."
      >
        <Btn variant="outline" onClick={reload}><RefreshCw size={14} /> Muat ulang</Btn>
        <Btn as={Link} to="/products/new"><Plus size={14} /> Tambah produk</Btn>
      </PageHeader>

      {status === 'offline' && (
        <Notice tone="warn" className="mb-5">
          Backend offline ({error}). Menampilkan snapshot katalog offline — perubahan CRUD memerlukan backend aktif.
        </Notice>
      )}

      <div className="mb-5 flex flex-wrap gap-3">
        <label className="relative flex-[1_1_260px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            className="field pl-10"
            placeholder="Cari nama atau slug produk…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Cari produk"
          />
        </label>
        <select className="field w-auto min-w-[170px]" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategori">
          <option value="semua">Semua kategori</option>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {rows.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {rows.map((p) => {
            const target = p.id ?? p.slug
            const isDeleting = deletingKey === target
            return (
              <ProductCard key={p.slug} p={p} badge={p.is_featured ? 'Unggulan' : null}>
                <Btn
                  as={Link}
                  to={`/products/edit?slug=${encodeURIComponent(p.slug)}`}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <Pencil size={12} /> Edit
                </Btn>
                <IconBtn
                  as="a"
                  href={`${CONFIG.websiteUrl}/produk/${p.slug}`}
                  target="_blank"
                  rel="noopener"
                  title="Lihat di web"
                  aria-label={`Lihat ${p.name} di web`}
                >
                  <ExternalLink size={15} />
                </IconBtn>
                <IconBtn
                  disabled={isDeleting || status === 'offline'}
                  onClick={() => handleDelete(p)}
                  title="Hapus produk"
                  aria-label={`Hapus ${p.name}`}
                  className="hover:!bg-bad hover:!text-white disabled:opacity-50"
                >
                  <Trash2 size={15} />
                </IconBtn>
              </ProductCard>
            )
          })}
        </div>
      ) : (
        <div className="card">
          {!products.length ? (
            <Empty title="Belum ada produk" text="Tambahkan produk pertama ke katalog server.">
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

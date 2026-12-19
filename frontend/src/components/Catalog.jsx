import { useMemo, useState } from 'react'
import { ArrowRight, ImageOff, RefreshCw, Search } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading } from './ui'
import { useCatalog } from '../context/CatalogContext'
import { priceLabel } from '../lib/estimate'

function getSortPrice(product) {
  const value = Number(product.price?.[0])
  return Number.isFinite(value) && value > 0 ? value : null
}

function comparePrice(a, b, descending = false) {
  const priceA = getSortPrice(a)
  const priceB = getSortPrice(b)
  if (priceA === null && priceB === null) return a.name.localeCompare(b.name, 'id')
  if (priceA === null) return 1
  if (priceB === null) return -1
  return (descending ? priceB - priceA : priceA - priceB) || a.name.localeCompare(b.name, 'id')
}

export default function Catalog({ category, onCategory, searchQuery = '', onSearch }) {
  const { products, categoryCounts, loading, usingFallback, error, refresh } = useCatalog()
  const [sortBy, setSortBy] = useState('featured')

  const items = useMemo(() => {
    const query = String(searchQuery || '').trim().toLocaleLowerCase('id')
    const filtered = products.filter((product) => {
      const categoryMatch = category === 'Semua' || product.cat === category
      const searchable = [
        product.name,
        product.slug,
        product.category,
        product.cat,
        product.description,
        product.material,
        ...(product.materials || []).map((material) => material.name),
      ].join(' ').toLocaleLowerCase('id')
      return categoryMatch && (!query || searchable.includes(query))
    })

    return filtered.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'id')
      if (sortBy === 'price-asc') return comparePrice(a, b)
      if (sortBy === 'price-desc') return comparePrice(a, b, true)
      return Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured)) || a.name.localeCompare(b.name, 'id')
    })
  }, [products, category, searchQuery, sortBy])

  const resetFilters = () => {
    onCategory('Semua')
    onSearch?.('')
    setSortBy('featured')
  }

  return (
    <section id="katalog" className="relative scroll-mt-24 border-b border-ink py-24">
      <Doodle className="right-24 top-16 hidden lg:block" size={64} />
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <Eyebrow>Katalog</Eyebrow>
            <Heading className="mt-3">Jelajahi katalog produk</Heading>
            <p className="mt-3 text-[11px] text-muted">
              {items.length} dari {products.length} produk ditampilkan
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori">
            {Object.entries(categoryCounts).map(([name, total]) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={category === name}
                onClick={() => onCategory(name)}
                className={'cursor-pointer border border-ink px-4 py-2 text-[11px] font-medium transition ' + (category === name ? 'bg-ink text-surface' : 'bg-surface hover:bg-paper')}
              >
                {name} ({total})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid gap-3 border border-ink bg-surface p-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <label className="flex min-w-0 items-center gap-3 border-b border-rule pb-2 sm:border-b-0 sm:pb-0">
            <Search size={15} className="shrink-0 text-muted" />
            <input
              value={searchQuery}
              onChange={(event) => onSearch?.(event.target.value)}
              placeholder="Cari nama produk, kategori, atau bahan..."
              aria-label="Cari produk berdasarkan nama, kategori, atau bahan"
              className="w-full min-w-0 bg-transparent py-2 text-[12px] outline-none placeholder:text-subtle"
            />
          </label>
          <label className="flex items-center gap-3 text-[11px]">
            <span className="shrink-0 font-mono uppercase tracking-wider text-muted">Urutkan</span>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Urutkan produk"
              className="min-w-0 cursor-pointer border border-rule bg-transparent px-3 py-2 text-[11px] outline-none"
            >
              <option value="featured">Produk unggulan</option>
              <option value="name">Nama A–Z</option>
              <option value="price-asc">Harga terendah</option>
              <option value="price-desc">Harga tertinggi</option>
            </select>
          </label>
        </div>

        {usingFallback && (
          <div className="mt-6 flex flex-col gap-3 border border-ink bg-paper px-4 py-4 sm:flex-row sm:items-center sm:justify-between" role="status" aria-live="polite">
            <div>
              <p className="text-[11px] font-semibold text-ink">
                {loading ? 'Mencoba menghubungkan kembali ke server katalog…' : 'Server katalog belum dapat dihubungi.'}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {error || 'Data cadangan sedang ditampilkan. Harga final tetap dikonfirmasi Owner.'}
              </p>
            </div>
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-2 border border-ink px-4 py-2.5 text-[11px] font-semibold transition hover:bg-ink hover:text-surface disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Menghubungkan…' : 'Coba lagi'}
            </button>
          </div>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {loading && products.length === 0
            ? Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="animate-pulse border border-ink bg-surface">
                  <div className="aspect-[3/4] bg-rule" />
                  <div className="space-y-2 border-t border-ink p-3">
                    <div className="h-3 w-4/5 bg-rule" />
                    <div className="h-2 w-2/3 bg-rule" />
                  </div>
                </div>
              ))
            : items.map((product) => (
                <a
                  key={product.slug}
                  href={'/produk/' + encodeURIComponent(product.slug)}
                  aria-label={'Lihat detail ' + product.name}
                  className="group cursor-pointer border border-ink bg-surface text-left transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#222]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-rule">
                    {product.image_url ? (
                      <img
                        src={'/images/' + product.image_url}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3 bg-paper px-4 text-center text-muted" role="img" aria-label={'Foto ' + product.name + ' belum tersedia'}>
                        <ImageOff size={24} strokeWidth={1.25} />
                        <span className="font-mono text-[9px] uppercase tracking-wider">Foto belum tersedia</span>
                      </div>
                    )}
                    {product.is_featured && (
                      <span className="absolute right-2 top-2 bg-ink px-2 py-1 font-mono text-[8px] uppercase tracking-wider text-surface">
                        Unggulan
                      </span>
                    )}
                    <span className="absolute left-2 top-2 max-w-[75%] truncate bg-surface/90 px-1.5 py-0.5 font-mono text-[9px] text-muted">
                      {product.slug}
                    </span>
                  </div>
                  <div className="border-t border-ink p-3">
                    <p className="text-[12px] font-bold leading-snug">{product.name}</p>
                    <p className="mt-1 text-[9px] uppercase tracking-wider text-muted">{product.cat}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] text-muted">{product.material}</p>
                    <p className="mt-2 font-mono text-[10px]">{priceLabel(product)}</p>
                    <p className="mt-1 font-mono text-[9px] text-muted">Min. order {product.min_order} pcs</p>
                  </div>
                </a>
              ))}
        </div>

        {!loading && items.length === 0 && (
          <div className="mt-8 border border-ink bg-surface px-6 py-12 text-center">
            <Eyebrow>Produk tidak ditemukan</Eyebrow>
            <p className="mt-3 font-serif text-[26px]">Coba kata kunci atau kategori lain.</p>
            <p className="mt-2 text-[11px] text-muted">Pencarian hanya mencakup data produk dan bahan yang tersedia di katalog.</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-6 inline-flex items-center gap-2 border border-ink px-5 py-2.5 text-[11px] font-semibold transition hover:bg-ink hover:text-surface"
            >
              Hapus filter <ArrowRight size={13} />
            </button>
          </div>
        )}

        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-muted">
            Katalog dan tarif mengikuti API Ken Konveksi. Harga merupakan estimasi, bukan penawaran final.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-2 border border-ink px-5 py-2.5 text-[12px] font-medium transition hover:bg-ink hover:text-surface"
          >
            Lihat semua {categoryCounts.Semua ?? 0} produk <ArrowRight size={13} />
          </button>
        </div>
      </Container>
    </section>
  )
}

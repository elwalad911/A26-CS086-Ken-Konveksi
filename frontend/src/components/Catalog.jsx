import { ArrowRight } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading } from './ui'
import { useCatalog } from '../context/CatalogContext'
import { priceLabel } from '../lib/estimate'

export default function Catalog({ category, onCategory }) {
  const { products, categoryCounts, loading, usingFallback } = useCatalog()
  const items = products.filter(
    (product) => category === 'Semua' || product.cat === category,
  )

  return (
    <section id="katalog" className="relative scroll-mt-24 border-b border-ink py-24">
      <Doodle className="right-24 top-16 hidden lg:block" size={64} />
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <Eyebrow>Katalog</Eyebrow>
            <Heading className="mt-3">Produk yang pernah kami jahit</Heading>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori">
            {Object.entries(categoryCounts).map(([name, total]) => (
              <button
                key={name}
                role="tab"
                aria-selected={category === name}
                onClick={() => onCategory(name)}
                className={`cursor-pointer border border-ink px-4 py-2 text-[11px] font-medium transition ${category === name ? 'bg-ink text-surface' : 'bg-surface hover:bg-paper'}`}
              >
                {name} ({total})
              </button>
            ))}
          </div>
        </div>

        {usingFallback && (
          <p className="mt-6 border border-ink bg-paper px-4 py-3 text-[11px] text-muted">
            Server katalog tidak dapat dihubungi. Menampilkan data cadangan offline; harga & stok final tetap dari Owner.
          </p>
        )}

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {loading && items.length === 0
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
                  href={`/produk/${product.slug}`}
                  aria-label={`Lihat detail ${product.name}`}
                  className="group cursor-pointer border border-ink bg-surface text-left transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#222]"
                >
                  <div className="relative aspect-[3/4] overflow-hidden bg-rule">
                    <img
                      src={`/images/${product.img}`}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute left-2 top-2 bg-surface/90 px-1.5 py-0.5 font-mono text-[9px] text-muted">
                      {product.slug}
                    </span>
                  </div>
                  <div className="border-t border-ink p-3">
                    <p className="text-[12px] font-bold leading-snug">{product.name}</p>
                    <p className="mt-1 line-clamp-2 text-[10px] text-muted">{product.material}</p>
                    <p className="mt-2 font-mono text-[10px]">{priceLabel(product)}</p>
                  </div>
                </a>
              ))}
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-muted">
            Katalog & tarif mengikuti API Ken Konveksi. Harga adalah estimasi, bukan penawaran final.
          </p>
          <a href="#katalog" className="inline-flex items-center justify-center gap-2 border border-ink px-5 py-2.5 text-[12px] font-medium transition hover:bg-ink hover:text-surface">
            Lihat semua {categoryCounts.Semua ?? 0} produk <ArrowRight size={13} />
          </a>
        </div>
      </Container>
    </section>
  )
}

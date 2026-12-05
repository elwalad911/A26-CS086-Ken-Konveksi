import { ArrowRight } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading } from './ui'
import { CATEGORY_COUNTS, PRODUCTS } from '../data'
import { priceLabel } from '../lib/estimate'

export default function Catalog({ category, onCategory }) {
  const items = PRODUCTS.filter((p) => category === 'Semua' || p.cat === category)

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
            {Object.entries(CATEGORY_COUNTS).map(([name, n]) => (
              <button
                key={name}
                role="tab"
                aria-selected={category === name}
                onClick={() => onCategory(name)}
                className={`cursor-pointer border border-ink px-4 py-2 text-[11px] font-medium transition ${category === name ? 'bg-ink text-surface' : 'bg-surface hover:bg-paper'}`}
              >
                {name} ({n})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {items.map((p) => (
            <a
              key={p.id}
              href={`/produk/${p.id}`}
              aria-label={`Lihat detail ${p.name}`}
              className="group cursor-pointer border border-ink bg-surface text-left transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#222]"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-rule">
                <img src={`/images/${p.img}`} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]" />
                <span className="absolute left-2 top-2 font-mono text-[9px] text-muted">{p.id}</span>
              </div>
              <div className="border-t border-ink p-3">
                <p className="text-[12px] font-bold leading-snug">{p.name}</p>
                <p className="mt-1 text-[10px] text-muted">{p.material}</p>
                <p className="mt-2 font-mono text-[10px]">{priceLabel(p)}</p>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-[11px] text-muted">Foto &amp; tarif dari Dataset Ken Konveksi · tarif = acuan produksi historis, bukan penawaran final.</p>
          <a href="#katalog" className="inline-flex items-center justify-center gap-2 border border-ink px-5 py-2.5 text-[12px] font-medium transition hover:bg-ink hover:text-surface">
            Lihat semua {CATEGORY_COUNTS.Semua} produk <ArrowRight size={13} />
          </a>
        </div>
      </Container>
    </section>
  )
}

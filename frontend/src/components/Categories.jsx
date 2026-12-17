import { ArrowRight, ImageOff } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading } from './ui'
import { useCatalog } from '../context/CatalogContext'

export default function Categories({ onStart }) {
  const { categories, loading } = useCatalog()

  return (
    <section id="produk" className="relative scroll-mt-24 bg-gradient-to-b from-surface/60 to-paper py-24">
      <Doodle className="left-10 top-10 hidden lg:block" size={72} />
      <Container>
        <div className="mx-auto max-w-[560px] text-center">
          <Eyebrow>Jenis produk</Eyebrow>
          <Heading className="mt-4">Mau bikin apa hari ini?</Heading>
          <p className="mt-4 text-[13px] leading-relaxed text-muted">
            Pilih jenis pakaian yang ingin kamu kustomisasi. Setiap jenis punya pilihan model dan bahan sendiri.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {loading && categories.length === 0
            ? Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="animate-pulse border border-ink bg-surface">
                  <div className="h-[400px] bg-rule" />
                  <div className="h-24 border-t border-ink" />
                </div>
              ))
            : categories.map((category) => (
                <article key={category.name} className="border border-ink bg-surface">
                  <div className="relative h-[400px] overflow-hidden bg-rule">
                    {category.img ? (
                      <img
                        src={'/images/' + category.img}
                        alt={category.name}
                        loading="lazy"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3 bg-paper px-6 text-center text-muted" role="img" aria-label={'Foto kategori ' + category.name + ' belum tersedia'}>
                        <ImageOff size={28} strokeWidth={1.25} />
                        <span className="font-mono text-[9px] uppercase tracking-wider">Foto kategori belum tersedia</span>
                      </div>
                    )}
                    <span className="absolute left-3 top-3 bg-ink px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-surface">
                      {category.models} model
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-4 border-t border-ink p-5">
                    <div>
                      <h3 className="font-serif text-[28px] leading-none">{category.name}</h3>
                      <p className="mt-2 text-[11px] text-muted">{category.text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStart(category.name)}
                      className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-bold hover:text-muted"
                    >
                      Lihat produk <ArrowRight size={12} />
                    </button>
                  </div>
                </article>
              ))}
        </div>
      </Container>
    </section>
  )
}

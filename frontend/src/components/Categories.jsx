import { ArrowRight } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading } from './ui'
import { CATEGORIES } from '../data'

export default function Categories({ onStart }) {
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
          {CATEGORIES.map((c) => (
            <article key={c.name} className="border border-ink bg-surface">
              <div className="relative h-[400px] overflow-hidden bg-rule">
                <img src={`/images/${c.img}`} alt={c.name} loading="lazy" className="h-full w-full object-cover object-top" />
                <span className="absolute left-3 top-3 bg-ink px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-surface">{c.models} model</span>
              </div>
              <div className="flex items-end justify-between gap-4 border-t border-ink p-5">
                <div>
                  <h3 className="font-serif text-[28px] leading-none">{c.name}</h3>
                  <p className="mt-2 text-[11px] text-muted">{c.text}</p>
                </div>
                <button onClick={() => onStart(c.name)} className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-bold hover:text-muted">
                  Mulai kustom <ArrowRight size={12} />
                </button>
              </div>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

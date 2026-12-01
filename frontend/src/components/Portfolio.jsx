import { Instagram } from 'lucide-react'
import ShirtArt from './ShirtArt'
import { Btn, Container, Eyebrow, SectionTitle } from './ui'
import { PORTFOLIO } from '../data'

export default function Portfolio() {
  return (
    <section id="portofolio" className="scroll-mt-24 pb-24">
      <Container>
        <div className="flex items-end justify-between gap-6">
          <div>
            <Eyebrow>Portfolio</Eyebrow>
            <SectionTitle className="mt-3 max-w-[420px]">Hasil karya yang sudah dipakai ribuan orang.</SectionTitle>
          </div>
          <Btn variant="light" className="hidden sm:inline-flex">Lihat di Instagram <Instagram size={13} /></Btn>
        </div>

        <div className="mt-12 grid h-auto gap-4 md:h-[440px] md:grid-cols-[1.4fr_1fr_1fr] md:grid-rows-2">
          {PORTFOLIO.map((p) => (
            <figure key={p.title} className={`relative grid min-h-[220px] place-items-center overflow-hidden rounded-3xl ${p.cls || ''}`} style={{ background: p.bg }}>
              <ShirtArt kind={p.art} color={p.color} className={p.cls ? 'w-56' : 'w-32 translate-x-12 -translate-y-3'} />
              <figcaption className="absolute bottom-4 left-4 rounded-xl bg-white px-3 py-2 shadow-sm">
                <p className="text-[11px] font-bold">{p.title}</p>
                <p className="text-[9px] text-muted">{p.meta}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  )
}

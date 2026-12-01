import { Star } from 'lucide-react'
import { Container, Eyebrow, SectionTitle } from './ui'
import { TESTIMONIALS } from '../data'

export default function Testimonials() {
  return (
    <section className="bg-sand py-24">
      <Container>
        <div className="text-center">
          <Eyebrow center>Testimoni</Eyebrow>
          <SectionTitle className="mx-auto mt-3 max-w-[460px]">Kata mereka tentang KEN_KONVEKSI.</SectionTitle>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className={`rounded-3xl p-6 shadow-sm ${t.dark ? 'bg-navy text-white' : 'border border-line bg-white'}`}>
              <div className="flex gap-0.5 text-[#F59E0B]">{[...Array(5)].map((_, i) => <Star key={i} size={12} />)}</div>
              <blockquote className={`mt-4 text-[13px] leading-relaxed ${t.dark ? 'text-white/80' : 'text-muted'}`}>“{t.text}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full text-xs font-bold text-white" style={{ background: t.avatar }}>{t.initial}</span>
                <span>
                  <span className="block text-xs font-bold">{t.name}</span>
                  <span className={`block text-[10px] ${t.dark ? 'text-subtle' : 'text-muted'}`}>{t.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  )
}

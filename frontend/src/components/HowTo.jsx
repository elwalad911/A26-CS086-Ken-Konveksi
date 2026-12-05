import { Check } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading } from './ui'
import { ASSURANCES, STEPS } from '../data'

export default function HowTo() {
  return (
    <section id="cara-pesan" className="relative scroll-mt-24 border-t border-ink py-24">
      <Doodle className="left-10 top-12 hidden lg:block" size={72} />
      <Container>
        <div className="text-center">
          <Eyebrow>Cara pesan</Eyebrow>
          <Heading className="mx-auto mt-4 max-w-[820px]">Empat langkah sampai pesananmu dijahit.</Heading>
        </div>

        <ol className="mt-14 grid gap-10 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <div className="flex items-center">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink font-serif text-lg ${i === 0 ? 'bg-ink text-surface' : 'bg-surface'}`}>{i + 1}</span>
                {i < STEPS.length - 1 && <span className="h-px flex-1 bg-rule" />}
              </div>
              <h3 className="mt-5 font-serif text-[24px] leading-none">{s.title}</h3>
              <p className="mt-3 max-w-[240px] text-[11px] leading-relaxed text-muted">{s.text}</p>
            </li>
          ))}
        </ol>

        <ul className="mt-12 flex flex-wrap justify-center gap-3">
          {ASSURANCES.map((a) => (
            <li key={a} className="flex items-center gap-2 border border-rule bg-surface px-4 py-2 text-[11px]"><Check size={12} /> {a}</li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

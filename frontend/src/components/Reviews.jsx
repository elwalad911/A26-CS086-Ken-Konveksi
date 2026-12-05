import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Container, Eyebrow, Heading } from './ui'
import { REVIEWS } from '../data'

export default function Reviews() {
  const [start, setStart] = useState(0)
  const shown = REVIEWS.map((_, i) => REVIEWS[(i + start) % REVIEWS.length])
  const go = (d) => setStart((s) => (s + d + REVIEWS.length) % REVIEWS.length)

  return (
    <section id="ulasan" className="scroll-mt-24 border-t border-ink py-24">
      <Container>
        <div className="flex items-end justify-between gap-6">
          <div>
            <Eyebrow>Ulasan pelanggan</Eyebrow>
            <Heading className="mt-3 max-w-[820px]">Kata mereka tentang hasil jahitan kami.</Heading>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] text-muted">{start + 1} / {REVIEWS.length}</span>
            <button aria-label="Sebelumnya" onClick={() => go(-1)} className="grid h-9 w-9 cursor-pointer place-items-center border border-ink transition hover:bg-ink hover:text-surface"><ArrowLeft size={14} /></button>
            <button aria-label="Berikutnya" onClick={() => go(1)} className="grid h-9 w-9 cursor-pointer place-items-center border border-ink transition hover:bg-ink hover:text-surface"><ArrowRight size={14} /></button>
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {shown.map((r) => (
            <figure key={r.ref} className="border border-ink bg-paper p-6">
              <span className="bg-ink px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-surface">{r.tag}</span>
              <blockquote className="mt-5 font-serif text-[21px] leading-snug">{r.text}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-rule text-xs font-bold">?</span>
                <span>
                  <span className="block text-[12px] font-bold">{r.name}</span>
                  <span className="block font-mono text-[9px] text-muted">{r.meta}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-6 font-mono text-[10px] text-muted">Placeholder — isi dengan ulasan nyata dari pelanggan Ken Konveksi. Jangan menampilkan ulasan karangan.</p>
      </Container>
    </section>
  )
}

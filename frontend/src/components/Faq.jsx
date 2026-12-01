import { useState } from 'react'
import { Bot, MessageCircle, Minus, Plus } from 'lucide-react'
import { Btn, Container, Eyebrow, SectionTitle } from './ui'
import { FAQS } from '../data'

export default function Faq() {
  const [open, setOpen] = useState(0)

  return (
    <section id="faq" className="scroll-mt-24 py-24">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.7fr]">
        <div>
          <Eyebrow>FAQ</Eyebrow>
          <SectionTitle className="mt-3">Pertanyaan yang sering ditanyakan.</SectionTitle>
          <div className="mt-8 rounded-3xl bg-navy p-6 text-white">
            <Bot size={18} className="text-brand" />
            <p className="mt-3 text-sm font-bold">Masih bingung?</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-subtle">Tanya Ken AI 24 jam — dari size chart, estimasi harga, sampai cek status pesanan.</p>
            <Btn className="mt-4 !px-4 !py-2.5 !text-[11px]">Chat dengan Ken AI <MessageCircle size={12} /></Btn>
          </div>
        </div>

        <div className="space-y-3">
          {FAQS.map((f, i) => {
            const isOpen = open === i
            return (
              <div key={f.q} className={`rounded-2xl border bg-white transition ${isOpen ? 'border-brand/50 shadow-sm' : 'border-line'}`}>
                <button
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-[13px] font-bold"
                >
                  {f.q}
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${isOpen ? 'bg-brand text-white' : 'bg-cream'}`}>
                    {isOpen ? <Minus size={12} /> : <Plus size={12} />}
                  </span>
                </button>
                {isOpen && <p className="px-6 pb-4 text-xs leading-relaxed text-muted">{f.a}</p>}
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

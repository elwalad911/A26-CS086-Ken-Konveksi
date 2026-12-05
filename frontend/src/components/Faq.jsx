import { useState } from 'react'
import { MessageCircle, Minus, Plus } from 'lucide-react'
import { Btn, Container, Doodle, Eyebrow, Heading, Logo, openKen } from './ui'
import { FAQS } from '../data'
import { waLink } from '../lib/estimate'

export default function Faq() {
  const [open, setOpen] = useState(0)

  return (
    <section id="faq" className="relative scroll-mt-24 border-t border-ink py-24">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.9fr]">
        <div className="relative">
          <Eyebrow>Pertanyaan umum</Eyebrow>
          <Heading size="text-3xl sm:text-[40px]" className="mt-3">Ada pertanyaan? Mungkin sudah terjawab di sini.</Heading>
          <div className="mt-8 border border-ink bg-night p-6 text-white">
            <Logo size={32} />
            <p className="mt-4 font-serif text-[24px] leading-tight">Belum menemukan jawaban?</p>
            <p className="mt-2 text-[11px] leading-relaxed text-white/60">Tanya Ken kapan saja, atau hubungi Owner lewat WhatsApp pada jam kerja.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Btn variant="light" onClick={openKen} className="!px-4 !py-2.5 !normal-case !tracking-normal !text-[11px]">Tanya Ken</Btn>
              <Btn variant="ghost" as="a" href={waLink('Halo Owner Ken Konveksi, saya ingin bertanya.')} target="_blank" rel="noreferrer" className="!px-4 !py-2.5 !normal-case !tracking-normal !text-[11px]">
                <MessageCircle size={12} /> WhatsApp
              </Btn>
            </div>
          </div>
          <Doodle className="-bottom-16 left-0 hidden lg:block" size={56} />
        </div>

        <div className="border-b border-ink">
          {FAQS.map((f, i) => {
            const isOpen = open === i
            return (
              <div key={f.q} className="border-t border-ink">
                <button onClick={() => setOpen(isOpen ? -1 : i)} aria-expanded={isOpen} className="grid w-full cursor-pointer grid-cols-[32px_1fr_auto] items-center gap-3 py-5 text-left">
                  <span className="font-mono text-[10px] text-subtle">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-[14px] font-medium">{f.q}</span>
                  {isOpen ? <Minus size={14} /> : <Plus size={14} />}
                </button>
                {isOpen && <p className="pb-5 pl-[44px] text-[12px] leading-relaxed text-muted">{f.a}</p>}
              </div>
            )
          })}
        </div>
      </Container>
    </section>
  )
}

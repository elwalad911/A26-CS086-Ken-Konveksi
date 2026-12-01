import { ArrowRight, Phone } from 'lucide-react'
import { Btn, Container } from './ui'

export default function CtaBanner() {
  return (
    <section className="pb-24">
      <Container>
        <div className="relative flex flex-col justify-between gap-8 overflow-hidden rounded-[32px] bg-gradient-to-r from-brand to-[#ff3d6e] p-10 text-white sm:p-16 lg:flex-row lg:items-center">
          <span className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-white/10" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Siap bikin seragam impianmu?</h2>
            <p className="mt-3 max-w-[400px] text-[13px] leading-relaxed text-white/80">
              Konsultasi gratis via WhatsApp — dapat mockup &amp; penawaran dalam 1×24 jam.
            </p>
          </div>
          <div className="relative flex flex-wrap gap-3">
            <Btn variant="light" className="!border-0">Chat WhatsApp <Phone size={13} /></Btn>
            <Btn variant="dark" onClick={() => (location.hash = 'pre-order')}>Mulai Pre-Order <ArrowRight size={14} /></Btn>
          </div>
        </div>
      </Container>
    </section>
  )
}

import { ArrowRight, FileText, MessageCircle, MessageSquare, Shirt } from 'lucide-react'
import { Btn, Doodle, openKen } from './ui'
import { HERO_FEATURES } from '../data'

const ICONS = { Shirt, MessageSquare, FileText, MessageCircle }

export default function Hero() {
  return (
    <section id="beranda" className="relative scroll-mt-24 px-6 pt-6 lg:px-12">
      <div className="relative grid min-h-[640px] overflow-hidden border border-ink bg-gradient-to-br from-night to-night-2 text-white lg:grid-cols-[1.45fr_1fr]">
        <div className="relative z-10 flex flex-col justify-center px-8 py-20 sm:px-12 lg:px-14">
          <p className="inline-flex w-fit items-center gap-2 border border-white/20 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-white/70" /> Konveksi custom · Min. order 12 pcs
          </p>

          <h1 className="mt-8 font-serif text-[56px] leading-[0.98] tracking-tight sm:text-[72px]">
            Bikin <em>jaket</em>
            <br />komunitas jadi
            <br />lebih gampang.
          </h1>

          <p className="mt-6 max-w-[430px] text-[13px] leading-relaxed text-white/70">
            Pilih model dan bahan dari katalog, hitung perkiraan harga sendiri, lalu kirim pesananmu langsung ke WhatsApp Owner.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Btn variant="light" as="a" href="#simulasi"><MessageCircle size={13} /> Konsultasi via WhatsApp</Btn>
            <Btn variant="ghost" as="a" href="#simulasi">Simulasikan pesanan <ArrowRight size={13} /></Btn>
          </div>

          <div className="mt-10 flex gap-1.5" aria-hidden="true">
            <span className="h-0.5 w-8 bg-white/50" /><span className="h-0.5 w-8 bg-white" />
            <span className="h-0.5 w-5 bg-white/25" /><span className="h-0.5 w-5 bg-white/25" />
          </div>
        </div>

        <div className="relative min-h-[420px]">
          <img src="/images/hoodie-hero.jpg" alt="Jaket hoodie fleece hitam" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-night via-night/50 to-transparent lg:via-night/20" />
          <p className="absolute bottom-24 left-6 flex items-center gap-2 bg-surface px-3 py-2 text-[11px] font-medium text-ink">
            <span className="font-mono text-[9px] text-muted">hoodie</span> Jaket Hoodie · Fleece
          </p>
        </div>

        <Doodle dark className="left-[52%] top-10 hidden lg:block" />
      </div>

      <div className="relative z-10 mx-6 -mt-14 grid grid-cols-2 border border-ink bg-surface lg:grid-cols-4">
        {HERO_FEATURES.map((f, i) => {
          const Icon = ICONS[f.icon]
          return (
            <div key={f.title} className={`p-6 ${i ? 'lg:border-l lg:border-rule' : ''} ${i % 2 ? 'border-l border-rule lg:border-l' : ''}`}>
              <span className="grid h-10 w-10 place-items-center bg-ink text-surface"><Icon size={16} /></span>
              <h3 className="mt-5 text-[13px] font-bold">{f.title}</h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{f.text}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

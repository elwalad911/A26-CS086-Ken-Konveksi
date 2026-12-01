import { ArrowRight, Sparkles, Star } from 'lucide-react'
import { Btn, Container } from './ui'
import ShirtArt from './ShirtArt'
import { STATS } from '../data'

export default function Hero() {
  return (
    <section id="beranda" className="scroll-mt-24 pb-24 pt-16">
      <Container className="grid items-center gap-16 lg:grid-cols-[1fr_460px]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 text-xs font-medium">
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-extrabold text-brand">BARU</span>
            Pre-Order Batch #12 dibuka — slot terbatas!
          </div>

          <h1 className="mt-6 text-5xl font-extrabold leading-[1.1] tracking-tight lg:text-[64px]">
            Produksi Kaos &amp; Seragam <span className="text-brand">Custom</span>, Rapi Sampai Jahitan Terakhir.
          </h1>

          <p className="mt-6 max-w-[520px] text-[15px] leading-relaxed text-muted">
            Dari kaos komunitas, PDH organisasi, hingga merchandise brand — KEN_KONVEKSI mengerjakan semuanya in-house
            dengan bahan premium, minimal order 12 pcs, dan estimasi selesai 7–14 hari kerja.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Btn onClick={() => (location.hash = 'pre-order')}>Mulai Pre-Order <ArrowRight size={15} /></Btn>
            <Btn variant="light" onClick={() => (location.hash = 'katalog')}>Lihat Katalog</Btn>
          </div>

          <dl className="mt-10 flex">
            {STATS.map((s, i) => (
              <div key={s.label} className={`pr-8 ${i ? 'border-l border-line pl-8' : ''}`}>
                <dt className="text-3xl font-extrabold tracking-tight">{s.value}</dt>
                <dd className="mt-1 text-xs text-muted">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Visual */}
        <div className="relative mx-auto w-full max-w-[440px]">
          <div className="relative grid h-[540px] place-items-center overflow-hidden rounded-[32px] bg-gradient-to-b from-navy to-[#1B2C4A] shadow-2xl shadow-navy/30">
            <div className="grid h-[340px] w-[340px] place-items-center rounded-full bg-[#F26B3D]">
              <ShirtArt kind="tee" color="#fff" className="w-[250px]">
                <text x="60" y="64" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0E1A2B">KEN</text>
                <text x="60" y="74" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0E1A2B">CREW</text>
              </ShirtArt>
            </div>
            <p className="absolute bottom-6 left-6 text-[11px] text-white/70">Cotton Combed 30s — Sablon Plastisol</p>
          </div>

          <div className="absolute -right-6 top-10 w-52 rounded-2xl bg-white p-4 shadow-xl">
            <p className="flex items-center gap-2 text-[11px] font-bold">
              <span className="grid h-5 w-5 place-items-center rounded-md bg-[#E8F5EC] text-success">✂</span> Sedang Diproduksi
            </p>
            <div className="mt-3 h-1.5 rounded-full bg-sand"><div className="h-full w-[70%] rounded-full bg-gradient-to-r from-brand to-[#ff4d6d]" /></div>
            <p className="mt-2 text-[10px] text-muted">Order #KK-2481 • 70% selesai</p>
          </div>

          <div className="absolute -left-10 bottom-24 flex items-center gap-3 rounded-2xl bg-white p-3 pr-5 shadow-xl">
            <div className="flex -space-x-2">
              {['#F59E0B', '#10B981', '#6366F1'].map((c) => <span key={c} className="h-6 w-6 rounded-full border-2 border-white" style={{ background: c }} />)}
            </div>
            <div>
              <div className="flex text-[#F59E0B]">{[...Array(5)].map((_, i) => <Star key={i} size={9} fill="currentColor" />)}</div>
              <p className="text-[11px] font-bold">Dipercaya 1.200+ klien</p>
            </div>
          </div>

          <span className="absolute -right-4 bottom-14 inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-[11px] font-bold text-white shadow-lg shadow-brand/30">
            <Sparkles size={11} /> Gratis Desain Mockup
          </span>
        </div>
      </Container>
    </section>
  )
}

import { ArrowRight, FileText, MessageSquare, Users } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading, Logo, openKen } from './ui'
import { BATCH } from '../data'
import { juta, sampleQuote } from '../lib/estimate'
import { useCatalog } from '../context/CatalogContext'
import { useCountdown } from '../hooks/useCountdown'

const pad = (n) => String(n).padStart(2, '0')

function Card({ icon: Icon, tag, title, text, cta, onClick, href, children }) {
  const CtaTag = href ? 'a' : 'button'
  return (
    <article className="border border-white/10 bg-night-2 p-6">
      <div className="flex items-start justify-between">
        <span className="grid h-10 w-10 place-items-center border border-white/30"><Icon size={15} /></span>
        <span className="bg-rule px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-ink">{tag}</span>
      </div>
      <div className="mt-5 flex min-h-[220px] flex-col justify-between bg-rule p-5 text-ink">{children}</div>
      <h3 className="mt-6 font-serif text-[28px] leading-none">{title}</h3>
      <p className="mt-3 text-[12px] leading-relaxed text-white/60">{text}</p>
      <CtaTag href={href} onClick={onClick} className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-bold hover:text-white/70">
        {cta} <ArrowRight size={12} />
      </CtaTag>
    </article>
  )
}

export default function Highlights() {
  const { products } = useCatalog()
  const t = useCountdown(BATCH.closes)
  const pct = Math.round((BATCH.filled / BATCH.total) * 100)
  const sample = products[0] ? sampleQuote(products[0], 50) : null

  return (
    <section id="fitur" className="relative border-t border-rule bg-night py-24 text-white">
      <Doodle dark className="left-6 top-12 hidden lg:block" size={72} />
      <Container>
        <div className="mx-auto max-w-[900px] text-center">
          <Eyebrow className="!text-white/60">Satu tempat, semua kebutuhan</Eyebrow>
          <Heading className="mt-4">Dari ide sampai pesanan, tanpa bolak-balik chat.</Heading>
          <p className="mx-auto mt-4 max-w-[420px] text-[13px] leading-relaxed text-white/60">
            Tiga fitur yang membantu kamu menentukan pesanan sebelum menghubungi Owner.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          <Card icon={MessageSquare} tag="Asisten AI" title="Tanya Ken" cta="Mulai chat" onClick={openKen}
            text="Tanyakan bahan yang cocok, ukuran, minimal order, atau lama pengerjaan. Ken menjawab dari katalog backend.">
            <div className="space-y-3">
              <p className="ml-auto w-fit bg-ink px-3 py-2 text-[11px] text-surface">Bahan PDH yang awet?</p>
              <p className="w-fit bg-surface px-3 py-2 text-[11px]">American Drill - tebal &amp; kuat.</p>
            </div>
            <Logo size={32} />
          </Card>

          <Card icon={FileText} tag="Hitung sendiri" title="Simulasi Estimasi" cta="Coba simulasi" href="#simulasi"
            text="Pilih produk, bahan, dan jumlah per ukuran. Perkiraan harga dan waktu pengerjaan dihitung server.">
            <div className="w-fit bg-ink px-4 py-3 text-surface">
              <p className="font-mono text-[9px] uppercase tracking-wider text-white/60">Estimasi - 50 pcs</p>
              <p className="mt-1 font-serif text-[22px] leading-none">{sample ? juta(sample.totalPrice) : '-'}</p>
            </div>
          </Card>

          <div id="pre-order" className="scroll-mt-24">
            <Card icon={Users} tag="Pesan bareng" title="Pre-Order Batch" cta="Lihat batch aktif" href="#pre-order"
              text="Gabung pesanan bersama untuk seragam komunitas atau angkatan. Batch dibuka dan ditutup sesuai jadwal.">
              <p className="font-serif text-[36px] leading-none tabular-nums">{pad(t.Hari)} : {pad(t.Jam)} : {pad(t.Menit)}</p>
              <div>
                <p className="mb-2 font-mono text-[10px]">Slot terisi {BATCH.filled} / {BATCH.total} pcs</p>
                <div className="h-1.5 bg-surface"><div className="h-full bg-ink" style={{ width: `${pct}%` }} /></div>
              </div>
            </Card>
          </div>
        </div>
      </Container>
    </section>
  )
}

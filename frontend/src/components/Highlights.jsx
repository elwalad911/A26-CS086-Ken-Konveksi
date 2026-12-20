import { ArrowRight, FileText, Layers, MessageSquare } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading, Logo, openKen } from './ui'
import { useCatalog } from '../context/CatalogContext'

function Card({ icon: Icon, tag, title, text, cta, onClick, href, children }) {
  return (
    <article className="border border-white/10 bg-night-2 p-6">
      <div className="flex items-start justify-between">
        <span className="grid h-10 w-10 place-items-center border border-white/30"><Icon size={15} /></span>
        <span className="bg-rule px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-ink">{tag}</span>
      </div>
      <div className="mt-5 flex min-h-[220px] flex-col justify-between bg-surface p-5 text-ink">{children}</div>
      <h3 className="mt-6 font-serif text-[28px] leading-none">{title}</h3>
      <p className="mt-3 text-[12px] leading-relaxed text-white/60">{text}</p>
      {href ? (
        <a href={href} className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-bold hover:text-white/70">
          {cta} <ArrowRight size={12} />
        </a>
      ) : (
        <button type="button" onClick={onClick} className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-bold hover:text-white/70">
          {cta} <ArrowRight size={12} />
        </button>
      )}
    </article>
  )
}

export default function Highlights() {
  const { fabrics, loading, usingFallback } = useCatalog()
  const fabricPreview = fabrics.slice(0, 3)

  return (
    <section id="fitur" className="relative border-t border-rule bg-night py-24 text-white">
      <Doodle dark className="left-6 top-12 hidden lg:block" size={72} />
      <Container>
        <div className="mx-auto max-w-[900px] text-center">
          <Eyebrow className="!text-white/60">Satu tempat, semua kebutuhan</Eyebrow>
          <Heading className="mt-4">Dari ide sampai pesanan, tanpa bolak-balik chat.</Heading>
          <p className="mx-auto mt-4 max-w-[420px] text-[13px] leading-relaxed text-white/60">
            Ken membantu mencari informasi, simulasi menghitung estimasi, dan katalog menunjukkan pilihan bahan yang tersedia.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          <Card
            icon={MessageSquare}
            tag="Asisten AI"
            title="Tanya Ken"
            cta="Mulai chat"
            onClick={openKen}
            text="Ajukan pertanyaan tentang produk, karakteristik bahan, ukuran, minimal order, atau proses pemesanan."
          >
            <div className="flex h-full flex-col justify-between gap-6">
              <Logo size={42} />
              <div>
                <p className="font-mono text-[9px] uppercase tracking-wider text-muted">Asisten katalog</p>
                <p className="mt-2 font-serif text-[22px] leading-tight">Punya pertanyaan sebelum memesan?</p>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">Mulai percakapan dengan Ken.</p>
              </div>
            </div>
          </Card>

          <Card
            icon={FileText}
            tag="Hitung sendiri"
            title="Simulasi Estimasi"
            cta="Coba simulasi"
            href="#simulasi"
            text="Pilih produk, bahan, dan jumlah per ukuran. Estimasi harga dihitung berdasarkan data katalog yang tersedia."
          >
            <div className="space-y-3">
              {['Pilih produk', 'Tentukan bahan', 'Atur ukuran dan jumlah'].map((step, index) => (
                <div key={step} className="flex items-center gap-3 border-b border-ink/15 pb-3 last:border-0 last:pb-0">
                  <span className="grid h-7 w-7 shrink-0 place-items-center border border-ink font-mono text-[10px]">{String(index + 1).padStart(2, '0')}</span>
                  <span className="text-[12px] font-medium">{step}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card
            icon={Layers}
            tag={usingFallback ? 'Data cadangan' : 'Data katalog'}
            title="Pilihan Bahan"
            cta="Lihat di simulasi"
            href="#simulasi"
            text="Periksa karakteristik bahan yang tercatat untuk membantu memilih sesuai kebutuhan produk."
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                {loading ? 'Memuat data bahan…' : fabrics.length + ' bahan terdaftar'}
              </p>
              {fabricPreview.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {fabricPreview.map((fabric) => (
                    <li key={fabric.code} className="border-b border-ink/15 pb-2 last:border-0 last:pb-0">
                      <p className="text-[12px] font-semibold">{fabric.name}</p>
                      {fabric.thickness && <p className="mt-0.5 text-[10px] text-muted">{fabric.thickness}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[11px] text-muted">
                  {loading ? 'Data bahan sedang dimuat.' : 'Informasi bahan belum tersedia.'}
                </p>
              )}
              {usingFallback && (
                <p className="mt-4 border-t border-ink/15 pt-3 text-[10px] leading-relaxed text-muted">
                  Data cadangan ditampilkan karena server katalog tidak terhubung.
                </p>
              )}
            </div>
          </Card>
        </div>
      </Container>
    </section>
  )
}

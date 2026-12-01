import Icon from './Icon'
import { Container, Eyebrow, SectionTitle } from './ui'
import { FEATURES } from '../data'

export default function Features() {
  return (
    <section className="py-24">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <Eyebrow>Kenapa KEN_KONVEKSI</Eyebrow>
            <SectionTitle className="mt-3">Kualitas butik, harga tetap bersahabat.</SectionTitle>
          </div>
          <p className="max-w-[360px] text-[13px] leading-relaxed text-muted">
            Semua proses — potong, jahit, sablon/bordir, hingga QC — dikerjakan in-house di workshop sendiri, jadi
            kualitas lebih terkontrol dan harga lebih efisien.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <article key={f.title} className="rounded-3xl border border-line bg-white p-6 shadow-sm">
              <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: f.bg, color: f.color }}>
                <Icon name={f.icon} size={18} />
              </span>
              <h3 className="mt-5 text-[15px] font-bold">{f.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">{f.text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

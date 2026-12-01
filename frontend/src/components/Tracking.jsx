import { Check, Package, Scissors } from 'lucide-react'
import { Btn, Container, Eyebrow, SectionTitle } from './ui'
import { TRACKING as T } from '../data'

export default function Tracking() {
  return (
    <section id="lacak" className="scroll-mt-24 py-24">
      <Container>
        <div className="grid gap-10 rounded-[32px] bg-white p-8 shadow-xl shadow-navy/5 sm:p-14 lg:grid-cols-2 lg:items-center">
          <div>
            <Eyebrow>Lacak Pesanan</Eyebrow>
            <SectionTitle className="mt-3">Pantau pesananmu secara real-time.</SectionTitle>
            <p className="mt-4 max-w-[420px] text-[13px] leading-relaxed text-muted">
              Masukkan nomor order dari invoice atau WhatsApp. Kamu juga dapat notifikasi otomatis setiap status berubah.
            </p>
            <form onSubmit={(e) => e.preventDefault()} className="mt-8 flex max-w-[440px] items-center gap-2 rounded-full border border-line bg-cream p-1.5 pl-4">
              <Package size={14} className="text-muted" />
              <input defaultValue={T.code} aria-label="Nomor order" className="min-w-0 flex-1 bg-transparent text-xs font-bold outline-none" />
              <Btn variant="dark" type="submit" className="!px-5 !py-2.5 !text-xs">Lacak</Btn>
            </form>
          </div>

          <div className="rounded-3xl border border-line bg-cream p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-extrabold">Order #{T.code}</h3>
                <p className="mt-1 text-[11px] text-muted">{T.summary}</p>
              </div>
              <span className="rounded-full bg-navy px-3 py-1 text-[11px] font-bold text-white">{T.progress}%</span>
            </div>

            <ol className="mt-6">
              {T.steps.map((s, i) => {
                const last = i === T.steps.length - 1
                return (
                  <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {!last && <span className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 ${s.state === 'done' ? 'bg-success' : 'bg-line'}`} />}
                    <span
                      className={`z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                        s.state === 'done' ? 'bg-success text-white' : s.state === 'active' ? 'bg-brand text-white ring-4 ring-brand/20' : 'bg-line'
                      }`}
                    >
                      {s.state === 'done' ? <Check size={14} /> : s.state === 'active' ? <Scissors size={13} /> : <span className="h-1.5 w-1.5 rounded-full bg-subtle" />}
                    </span>
                    <div>
                      <p className={`text-[13px] font-bold ${s.state === 'todo' ? 'text-muted' : ''}`}>{s.title}</p>
                      <p className="mt-0.5 text-[10px] text-muted">{s.note}</p>
                      {s.state === 'active' && <p className="mt-0.5 text-[10px] font-bold text-brand">Sedang berjalan</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  )
}

import { Container } from './ui'
import { TRUSTED } from '../data'

export default function TrustStrip() {
  return (
    <div className="bg-navy py-5">
      <Container className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <span className="text-[11px] text-subtle">Dipercaya oleh:</span>
        {TRUSTED.map((t) => (
          <span key={t} className="text-[13px] font-extrabold tracking-wide text-white/60">{t}</span>
        ))}
      </Container>
    </div>
  )
}

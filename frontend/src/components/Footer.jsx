import { Instagram, Mail, MessageCircle } from 'lucide-react'
import Icon from './Icon'
import { Container, Logo } from './ui'
import { CONTACT, FOOTER } from '../data'

export default function Footer() {
  return (
    <footer className="bg-navy pt-14 text-white">
      <Container>
        <div className="grid gap-10 pb-12 md:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
          <div>
            <Logo dark />
            <p className="mt-4 max-w-[240px] text-[11px] leading-relaxed text-subtle">
              Konveksi custom untuk komunitas, organisasi, dan brand lokal. Jahit rapi, harga bersahabat.
            </p>
            <div className="mt-4 flex gap-2">
              {[Instagram, MessageCircle, Mail].map((I, i) => (
                <a key={i} href="#" aria-label="Sosial media" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition hover:bg-brand"><I size={13} /></a>
              ))}
            </div>
          </div>

          {Object.entries(FOOTER).map(([title, links]) => (
            <div key={title}>
              <p className="text-xs font-bold">{title}</p>
              <ul className="mt-4 space-y-3">
                {links.map((l) => <li key={l}><a href="#" className="text-[11px] text-subtle transition hover:text-white">{l}</a></li>)}
              </ul>
            </div>
          ))}

          <div>
            <p className="text-xs font-bold">Kontak</p>
            <ul className="mt-4 space-y-3">
              {CONTACT.map((c) => (
                <li key={c.text} className="flex items-start gap-2 text-[11px] text-subtle">
                  <Icon name={c.icon} size={12} className="mt-0.5 shrink-0 text-brand" /> {c.text}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 py-6 text-[10px] text-subtle sm:flex-row">
          <p>© 2026 KEN_KONVEKSI. All rights reserved.</p>
          <p>Kebijakan Privasi • Syarat &amp; Ketentuan</p>
        </div>
      </Container>
    </footer>
  )
}

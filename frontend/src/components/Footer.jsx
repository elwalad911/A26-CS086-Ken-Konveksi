import { MessageCircle } from 'lucide-react'
import { Btn, Container, Doodle, Logo, openKen } from './ui'
import { FOOTER_LINKS } from '../data'
import { waLink } from '../lib/estimate'

function getFooterHref(section, label) {
  if (section === 'PRODUK') {
    if (label === 'Kemeja PDH & PDL') return '/?kategori=Kemeja#katalog'
    if (label === 'Hoodie & Jaket') return '/?kategori=Jaket#katalog'
    if (label === 'Jersey & Wearpack') return '/?kategori=Seragam#katalog'
    return '/#katalog'
  }

  if (section === 'BANTUAN') {
    if (label === 'Simulasi pesanan') return '/#simulasi'
    if (label === 'FAQ') return '/#faq'
    if (label === 'Cara pesan') return '/#cara-pesan'
  }

  if (section === 'KONTAK') {
    if (label.startsWith('WhatsApp:')) return waLink('Halo Owner Ken Konveksi, saya ingin bertanya.')
    if (label.startsWith('Instagram:')) return 'https://www.instagram.com/kenkonveksi/'
    if (label.startsWith('Alamat workshop:')) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(label.replace('Alamat workshop: ', ''))
    }
  }

  return null
}

function FooterItem({ section, label }) {
  if (section === 'BANTUAN' && label === 'Tanya Ken') {
    return (
      <button type="button" onClick={() => openKen()} className="text-left text-[11px] text-white/80 transition hover:text-white hover:underline hover:underline-offset-4">
        {label}
      </button>
    )
  }

  const href = getFooterHref(section, label)
  if (!href) return <span className="text-[11px] text-white/80">{label}</span>

  const external = href.startsWith('https://')
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      className="text-[11px] text-white/80 transition hover:text-white hover:underline hover:underline-offset-4"
    >
      {label}
    </a>
  )
}

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-rule bg-night text-white">
      <Doodle dark className="right-[34%] top-24 hidden lg:block" size={96} />
      <Container className="pt-20">
        <div className="flex flex-col justify-between gap-12 lg:flex-row">
          <div>
            <h2 className="font-serif text-[40px] leading-[1.05] tracking-tight sm:text-[48px]">
              Punya desain? Kirim saja,<br />kami bantu hitungkan.
            </h2>
            <Btn variant="light" as="a" href={waLink('Halo Owner Ken Konveksi, saya punya desain dan ingin dihitungkan.')} target="_blank" rel="noreferrer" className="mt-8 !normal-case !tracking-normal !text-[12px]">
              <MessageCircle size={14} /> Chat WhatsApp Owner
            </Btn>
          </div>

          <div className="grid grid-cols-2 gap-x-12 gap-y-8 sm:grid-cols-3">
            {Object.entries(FOOTER_LINKS).map(([title, links]) => (
              <div key={title}>
                <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/40">{title}</p>
                <ul className="mt-4 space-y-3">
                  {links.map((label) => (
                    <li key={label}>
                      <FooterItem section={title} label={label} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start gap-8 pb-16 sm:flex-row sm:items-center">
          <span className="relative">
            <Logo size={220} />
            <span className="absolute left-1/2 top-[69%] -translate-x-1/2 font-mono text-[8px] tracking-[0.25em] text-ink">KATALOG</span>
          </span>
          <p className="max-w-[420px] font-serif text-[28px] leading-snug text-white/90">
            Pakaian custom untuk tim, komunitas, dan usaha — dijahit sesuai pesanan.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-white/10 py-6 font-mono text-[9px] text-white/40 sm:flex-row">
          <p>© 2026 Ken Konveksi · Capstone Asah 2026 — A26-CS086</p>
          <p>Katalog tersinkron dengan API Ken Konveksi</p>
        </div>
      </Container>
    </footer>
  )
}

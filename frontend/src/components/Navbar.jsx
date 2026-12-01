import { Search, ShoppingCart } from 'lucide-react'
import { Btn, Container, Logo } from './ui'
import { NAV } from '../data'
import { useScrollSpy } from '../hooks/useScrollSpy'

const IDS = NAV.map((n) => n.id)

export default function Navbar() {
  const active = useScrollSpy(IDS)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur">
      <Container className="flex h-[87px] items-center justify-between">
        <Logo />

        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              className={`relative text-[13px] font-medium transition hover:text-ink ${active === n.id ? 'font-bold text-ink' : 'text-muted'}`}
            >
              {n.label}
              {active === n.id && <span className="absolute -bottom-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand" />}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button aria-label="Cari" className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-line bg-white">
            <Search size={16} />
          </button>
          <button aria-label="Keranjang" className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-line bg-white">
            <ShoppingCart size={16} />
            <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-brand text-[9px] font-bold text-white">1</span>
          </button>
          <Btn variant="dark" className="hidden !py-2.5 sm:inline-flex" onClick={() => (location.hash = 'pre-order')}>
            Pesan Sekarang
          </Btn>
        </div>
      </Container>
    </header>
  )
}

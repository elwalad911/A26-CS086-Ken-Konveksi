import { ArrowRight, ChevronDown, Search, ShoppingBag } from 'lucide-react'
import { Logo } from './ui'
import { NAV } from '../data'

export default function Navbar({ onCategory, homeBase = '' }) {
  const homeHref = (hash) => homeBase ? `${homeBase}${hash}` : hash

  return (
    <header className="sticky top-0 z-40 border-b border-ink bg-surface">
      <div className="flex h-[83px] items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-10">
          <a href={homeHref('#beranda')} aria-label="Ken Konveksi"><Logo /></a>

          <nav className="hidden items-center gap-8 text-[13px] font-medium lg:flex">
            {NAV.map((n) =>
              n.menu ? (
                <div key={n.label} className="group relative">
                  <button className="flex cursor-pointer items-center gap-1 py-6">
                    {n.label} <ChevronDown size={12} className="text-muted" />
                  </button>
                  <ul className="invisible absolute left-0 top-full min-w-40 border border-ink bg-surface opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {n.menu.map((m) => (
                      <li key={m}>
                        <a
                          href={homeBase ? `/?kategori=${encodeURIComponent(m)}#katalog` : '#katalog'}
                          onClick={homeBase ? undefined : () => onCategory?.(m)}
                          className="block px-4 py-2.5 hover:bg-paper"
                        >{m}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <a key={n.label} href={homeHref(n.href)} className="hover:text-muted">{n.label}</a>
              ),
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <a href={homeHref('#katalog')} aria-label="Cari produk" className="grid h-10 w-10 place-items-center rounded-full border border-ink transition hover:bg-paper">
            <Search size={15} />
          </a>
          <a href={homeHref('#simulasi')} aria-label="Draf pesanan" className="relative grid h-10 w-10 place-items-center rounded-full border border-ink transition hover:bg-paper">
            <ShoppingBag size={15} />
            <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-ink font-mono text-[9px] text-surface">3</span>
          </a>
          <a href={homeHref('#simulasi')} className="hidden items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[12px] font-semibold text-surface transition hover:bg-black sm:inline-flex">
            Pesan Sekarang <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </header>
  )
}

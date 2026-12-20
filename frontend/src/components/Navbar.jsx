import { useEffect, useState } from 'react'
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react'
import { Logo } from './ui'
import { NAV } from '../data'

export default function Navbar({ onCategory, onSearch, searchQuery = '', homeBase = '' }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [query, setQuery] = useState(searchQuery)
  const homeHref = (hash) => homeBase ? homeBase + hash : hash

  useEffect(() => {
    setQuery(searchQuery)
  }, [searchQuery])

  const submitSearch = (event) => {
    event.preventDefault()
    const value = query.trim()
    if (onSearch) {
      onSearch(value)
      setSearchOpen(false)
      window.setTimeout(() => {
        document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' })
      }, 0)
      return
    }
    if (homeBase) {
      window.location.href = '/?q=' + encodeURIComponent(value) + '#katalog'
    }
  }

  return (
    <header className="relative sticky top-0 z-40 border-b border-ink bg-surface">
      <div className="flex h-[83px] items-center justify-between px-6 lg:px-12">
        <div className="flex items-center gap-10">
          <a href={homeHref('#beranda')} aria-label="Ken Konveksi"><Logo /></a>

          <nav className="hidden items-center gap-8 text-[13px] font-medium lg:flex" aria-label="Navigasi utama">
            {NAV.map((item) =>
              item.menu ? (
                <div key={item.label} className="group relative">
                  <button type="button" className="flex cursor-pointer items-center gap-1 py-6">
                    {item.label} <ChevronDown size={12} className="text-muted" />
                  </button>
                  <ul className="invisible absolute left-0 top-full min-w-40 border border-ink bg-surface opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {item.menu.map((category) => (
                      <li key={category}>
                        <a
                          href={homeBase ? '/?kategori=' + encodeURIComponent(category) + '#katalog' : '#katalog'}
                          onClick={homeBase ? undefined : () => {
                            onCategory?.(category)
                            onSearch?.('')
                          }}
                          className="block px-4 py-2.5 hover:bg-paper"
                        >
                          {category}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <a key={item.label} href={homeHref(item.href)} className="hover:text-muted">{item.label}</a>
              ),
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label={searchOpen ? 'Tutup pencarian' : 'Cari produk'}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
            className="grid h-10 w-10 place-items-center rounded-full border border-ink transition hover:bg-paper"
          >
            {searchOpen ? <X size={15} /> : <Search size={15} />}
          </button>
          <a href={homeHref('#simulasi')} className="hidden items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[12px] font-semibold text-surface transition hover:bg-black sm:inline-flex">
            Pesan Sekarang <ArrowRight size={14} />
          </a>
          <button
            type="button"
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
            className="grid h-10 w-10 place-items-center rounded-full border border-ink transition hover:bg-paper lg:hidden"
          >
            {mobileOpen ? <X size={15} /> : <Menu size={15} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-rule bg-surface px-6 py-4 lg:hidden" aria-label="Navigasi mobile">
          <ul className="space-y-3">
            {NAV.map((item) => (
              <li key={item.label}>
                {item.menu ? (
                  <details className="group">
                    <summary className="cursor-pointer list-none py-1 text-[13px] font-medium">
                      <span className="inline-flex items-center gap-2">
                        {item.label} <ChevronDown size={12} className="text-muted transition group-open:rotate-180" />
                      </span>
                    </summary>
                    <ul className="mt-2 space-y-1 border-l border-rule pl-4">
                      {item.menu.map((category) => (
                        <li key={category}>
                          <a
                            href={homeBase ? '/?kategori=' + encodeURIComponent(category) + '#katalog' : '#katalog'}
                            onClick={() => {
                              onCategory?.(category)
                              onSearch?.('')
                              setMobileOpen(false)
                            }}
                            className="block py-2 text-[12px] text-muted hover:text-ink"
                          >
                            {category}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : (
                  <a
                    href={homeHref(item.href)}
                    onClick={() => setMobileOpen(false)}
                    className="block py-1 text-[13px] font-medium hover:text-muted"
                  >
                    {item.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}

      {searchOpen && (
        <form onSubmit={submitSearch} className="absolute right-6 top-full z-50 flex w-[min(420px,calc(100vw-3rem))] items-center gap-2 border border-ink bg-surface p-3 shadow-[4px_4px_0_0_#222] lg:right-12">
          <Search size={15} className="shrink-0 text-muted" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari kode PR, nama produk, kategori, atau bahan..."
            aria-label="Cari nama produk, kode PR, kategori, atau bahan"
            className="min-w-0 flex-1 bg-transparent py-2 text-[12px] outline-none placeholder:text-subtle"
          />
          <button type="submit" className="bg-ink px-3 py-2 text-[11px] font-semibold text-surface transition hover:bg-black">
            Cari
          </button>
        </form>
      )}
    </header>
  )
}

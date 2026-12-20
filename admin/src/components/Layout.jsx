import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ChartLine,
  ChevronDown,
  ClipboardList,
  Images,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackagePlus,
} from 'lucide-react'
import { Logo } from './ui'
import { Link, navigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import { useCollection } from '../lib/store'
import { useCatalog } from '../context/CatalogContext'
import { CONFIG } from '../lib/config'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/orders', icon: ClipboardList, label: 'Pesanan', badge: 'orders' },
  { sep: 'Katalog' },
  { to: '/products', icon: Package, label: 'Produk' },
  { to: '/products/new', icon: PackagePlus, label: 'Tambah Produk' },
  { to: '/fabrics', icon: Layers, label: 'Bahan' },
  { sep: 'Portofolio' },
  { to: '/portfolio', icon: Images, label: 'Portofolio' },
  { sep: 'Analitik' },
  { to: '/analytics', icon: ChartLine, label: 'Analisis Usaha' },
]

const isActive = (to, path) =>
  to === '/' ? path === '/' : path === to || (to === '/products' && path === '/products/edit')

function Sidebar({ path, open, onClose }) {
  const orders = useCollection('orders')
  const waiting = orders.filter((o) => o.status === 'menunggu').length
  const { status } = useCatalog()

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col overflow-y-auto border-r border-ink bg-night text-surface transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <Link to="/" onClick={onClose} className="flex items-center gap-3 border-b border-white/15 px-6 py-6">
        <Logo size={44} />
        <div>
          <b className="block font-serif text-2xl font-normal leading-none">Ken Konveksi</b>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">Admin Panel</span>
        </div>
      </Link>

      <nav className="grid gap-0.5 px-3 py-4" aria-label="Menu admin">
        {NAV.map((n, i) =>
          n.sep ? (
            <p key={i} className="px-3 pb-1.5 pt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">{n.sep}</p>
          ) : (
            <Link
              key={n.to}
              to={n.to}
              onClick={onClose}
              aria-current={isActive(n.to, path) ? 'page' : undefined}
              className={`flex items-center gap-3 px-3 py-2.5 text-[13px] font-medium transition ${
                isActive(n.to, path) ? 'bg-surface text-ink' : 'text-rule hover:bg-night-2 hover:text-white'
              }`}
            >
              <n.icon size={17} strokeWidth={1.6} />
              <span>{n.label}</span>
              {n.badge && waiting > 0 && (
                <span className={`ml-auto px-1.5 py-0.5 font-mono text-[11px] ${isActive(n.to, path) ? 'bg-ink text-surface' : 'bg-white/15 text-white'}`}>
                  {waiting}
                </span>
              )}
            </Link>
          ),
        )}
      </nav>

      <div className="mt-auto grid gap-3 border-t border-white/15 px-6 py-5">
        <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-white/70">
          <span className={`size-2 ${status === 'online' ? 'bg-[#3fae6b]' : status === 'offline' ? 'bg-bad' : 'bg-white/70'}`} />
          Backend {status === 'online' ? 'terhubung' : status === 'offline' ? 'offline' : 'memeriksa…'}
        </p>
        {CONFIG.websiteUrl ? (
          <a href={CONFIG.websiteUrl} target="_blank" rel="noopener" className="flex items-center gap-2 text-[13px] text-rule hover:text-white">
            <ArrowLeft size={15} /> Lihat website
          </a>
        ) : (
          <span
            aria-disabled="true"
            title="Tautan website belum diatur. Isi VITE_WEBSITE_URL saat build admin."
            className="flex cursor-not-allowed items-center gap-2 text-[13px] text-white/70"
          >
            <ArrowLeft size={15} /> Lihat website
          </span>
        )}
      </div>
    </aside>
  )
}

export function UserMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  const name = user?.name || 'Admin'

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex cursor-pointer items-center gap-3 border border-ink bg-surface py-1.5 pl-1.5 pr-3 text-left transition hover:bg-white"
      >
        <span className="grid size-8 place-items-center bg-ink font-mono text-[12px] text-surface">{name[0]?.toUpperCase()}</span>
        <span>
          <b className="block text-[13px] leading-tight">{name}</b>
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">Ken Konveksi</span>
        </span>
        <ChevronDown size={14} className={`text-muted transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-64 border border-ink bg-surface shadow-[4px_4px_0_0_#222]">
          <div className="border-b border-ink px-4 py-3">
            <div className="text-[13px] font-semibold">{name}</div>
            <div className="truncate text-[12px] text-muted">{user?.email}</div>
          </div>
          <button
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-3 text-[13px] font-medium text-bad hover:bg-paper"
          >
            <LogOut size={15} /> Keluar
          </button>
        </div>
      )}
    </div>
  )
}

export default function Layout({ path, children }) {
  const [menu, setMenu] = useState(false)
  useEffect(() => setMenu(false), [path])

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Bar atas di HP */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink bg-surface px-4 py-3 lg:hidden">
        <Logo size={36} />
        <b className="font-serif text-xl font-normal">Admin</b>
        <button onClick={() => setMenu(true)} aria-label="Buka menu" className="ml-auto grid size-10 place-items-center border border-ink">
          <Menu size={18} />
        </button>
      </div>
      {menu && <div className="fixed inset-0 z-[39] bg-night/50 lg:hidden" onClick={() => setMenu(false)} />}

      <Sidebar path={path} open={menu} onClose={() => setMenu(false)} />

      <main className="min-w-0 px-5 pb-16 pt-6 sm:px-8 lg:px-12 lg:pt-8">
        <div className="mb-6 flex justify-end">
          <UserMenu />
        </div>
        {children}
      </main>
    </div>
  )
}

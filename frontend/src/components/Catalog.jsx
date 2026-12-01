import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, Heart, Plus, Search, Star } from 'lucide-react'
import ShirtArt from './ShirtArt'
import { Btn, Container, Eyebrow, SectionTitle } from './ui'
import { CATEGORIES, PRODUCTS, rp } from '../data'

const SORTS = {
  Terlaris: () => 0,
  'Harga terendah': (a, b) => a.price - b.price,
  'Harga tertinggi': (a, b) => b.price - a.price,
}

function ProductCard({ p }) {
  const [liked, setLiked] = useState(false)
  return (
    <article className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative grid h-[260px] place-items-center" style={{ background: p.bg }}>
        <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${p.hot ? 'bg-brand text-white' : 'bg-white text-ink'}`}>
          {p.badge}
        </span>
        <button
          aria-label="Simpan ke favorit"
          onClick={() => setLiked(!liked)}
          className="absolute right-3 top-3 grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white"
        >
          <Heart size={13} className={liked ? 'text-brand' : ''} fill={liked ? 'currentColor' : 'none'} />
        </button>
        <ShirtArt kind={p.art} color={p.color} className="w-36" />
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-bold uppercase tracking-wider text-muted">{p.cat}</span>
          <span className="flex items-center gap-1 font-bold">
            <Star size={10} className="text-[#F59E0B]" fill="currentColor" />
            {p.rating} <span className="font-normal text-subtle">({p.reviews})</span>
          </span>
        </div>
        <h3 className="mt-2 min-h-10 text-sm font-bold leading-snug">{p.name}</h3>
        <div className="mt-2 flex gap-1.5">
          {p.swatches.map((c) => <span key={c} className="h-3 w-3 rounded-full ring-1 ring-line" style={{ background: c }} />)}
        </div>
        <div className="mt-3 flex items-end justify-between">
          <div>
            <p className="text-[10px] text-muted">Mulai dari</p>
            <p className="text-lg font-extrabold tracking-tight">{rp(p.price)}</p>
          </div>
          <button aria-label="Tambah" className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-navy text-white transition hover:bg-brand">
            <Plus size={16} />
          </button>
        </div>
      </div>
    </article>
  )
}

export default function Catalog() {
  const [cat, setCat] = useState('Semua')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('Terlaris')

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PRODUCTS
      .filter((p) => (cat === 'Semua' || p.cat === cat) && (!q || p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q)))
      .sort(SORTS[sort])
  }, [cat, query, sort])

  return (
    <section id="katalog" className="scroll-mt-24 pb-24">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <Eyebrow>Katalog Produk</Eyebrow>
            <SectionTitle className="mt-3">Pilih produk, kami yang jahitkan.</SectionTitle>
            <p className="mt-3 max-w-[420px] text-[13px] leading-relaxed text-muted">
              Harga sudah termasuk sablon 1 titik (A4). Klik produk untuk lihat detail bahan, warna, dan size chart.
            </p>
          </div>
          <label className="flex h-11 w-full items-center gap-2 rounded-full border border-line bg-white px-4 lg:w-[340px]">
            <Search size={14} className="text-subtle" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari produk, bahan, atau warna..."
              className="w-full bg-transparent text-xs outline-none placeholder:text-subtle"
            />
          </label>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition ${cat === c ? 'border-navy bg-navy text-white' : 'border-line bg-white hover:bg-sand'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <label className="relative">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="cursor-pointer appearance-none rounded-full border border-line bg-white py-2 pl-4 pr-9 text-xs font-semibold outline-none"
            >
              {Object.keys(SORTS).map((s) => <option key={s} value={s}>Urutkan: {s}</option>)}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </label>
        </div>

        {items.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((p) => <ProductCard key={p.id} p={p} />)}
          </div>
        ) : (
          <p className="mt-16 text-center text-sm text-muted">Produk tidak ditemukan. Coba kata kunci lain.</p>
        )}

        <div className="mt-10 text-center">
          <Btn variant="light">Lihat Semua Produk (48) <ArrowRight size={14} /></Btn>
        </div>
      </Container>
    </section>
  )
}

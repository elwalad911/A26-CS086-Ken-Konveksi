import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Maximize2, RefreshCw, X } from 'lucide-react'
import { Container, Doodle, Eyebrow, Heading, SafeImage } from './ui'
import { fetchPortfolio } from '../lib/api'

const CATEGORIES = ['Semua', 'Celana', 'Jaket', 'Kemeja']

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export default function Portfolio() {
  const [category, setCategory] = useState('Semua')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)

  const load = useCallback(async (activeCategory) => {
    setLoading(true)
    setError('')
    try {
      const rows = await fetchPortfolio(activeCategory)
      setItems(rows)
    } catch (err) {
      setItems([])
      setError(
        err?.message ||
          'Gagal memuat data portofolio dari server Ken Konveksi.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setItems([])
    setLoading(true)
    setError('')
    fetchPortfolio(category)
      .then((rows) => {
        if (cancelled) return
        setItems(rows)
      })
      .catch((err) => {
        if (cancelled) return
        setItems([])
        setError(
          err?.message ||
            'Gagal memuat data portofolio dari server Ken Konveksi.',
        )
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [category])

  useEffect(() => {
    if (!selected) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [selected])

  return (
    <section
      id="portofolio"
      className="relative scroll-mt-24 border-b border-ink bg-paper py-24"
    >
      <Doodle className="left-10 top-12 hidden lg:block" size={72} />
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[640px]">
            <Eyebrow>Portofolio</Eyebrow>
            <Heading className="mt-3">Hasil produksi yang sudah dikerjakan.</Heading>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              Dokumentasi hasil jahitan Ken Konveksi yang ditayangkan langsung
              dari database portofolio. Klik kartu untuk melihat foto dan detail
              produksinya.
            </p>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Filter kategori portofolio"
          >
            {CATEGORIES.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={category === name}
                onClick={() => setCategory(name)}
                className={
                  'cursor-pointer border border-ink px-4 py-2 text-[11px] font-medium transition ' +
                  (category === name
                    ? 'bg-ink text-surface'
                    : 'bg-surface hover:bg-rule/40')
                }
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            className="mt-8 flex flex-col gap-3 border border-ink bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            role="alert"
          >
            <div>
              <p className="text-[12px] font-semibold text-ink">
                Portofolio belum dapat dimuat.
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                {error}
              </p>
            </div>
            <button
              type="button"
              onClick={() => load(category)}
              className="inline-flex shrink-0 items-center justify-center gap-2 border border-ink px-4 py-2.5 text-[11px] font-semibold transition hover:bg-ink hover:text-surface"
            >
              <RefreshCw size={13} /> Coba lagi
            </button>
          </div>
        )}

        {loading && items.length === 0 ? (
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse border border-ink bg-surface"
              >
                <div className="aspect-[4/3] bg-rule" />
                <div className="space-y-2 border-t border-ink p-4">
                  <div className="h-3 w-3/4 bg-rule" />
                  <div className="h-2 w-1/2 bg-rule" />
                  <div className="h-2 w-full bg-rule" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length > 0 ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const meta = [
                item.material_name,
                item.quantity_pcs ? `${item.quantity_pcs} pcs` : '',
                item.client_name ? `Klien: ${item.client_name}` : '',
              ].filter(Boolean)
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelected(item)}
                  aria-label={`Lihat detail portofolio ${item.title}`}
                  className="group flex cursor-pointer flex-col border border-ink bg-surface text-left transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#222]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-rule">
                    <SafeImage
                      src={item.image_url}
                      alt={item.title}
                      loading="lazy"
                      fallbackLabel="Foto belum diunggah"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute left-2 top-2 bg-ink px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-surface">
                      {item.category}
                    </span>
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 border border-ink bg-surface px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-ink opacity-0 transition group-hover:opacity-100">
                      <Maximize2 size={10} /> Perbesar
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col border-t border-ink p-4">
                    <h3 className="text-[15px] font-bold leading-snug">
                      {item.title}
                    </h3>
                    {meta.length > 0 && (
                      <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                        {meta.join(' · ')}
                      </p>
                    )}
                    {item.description && (
                      <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-muted">
                        {item.description}
                      </p>
                    )}
                    <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                      Lihat foto <ArrowRight size={12} />
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        ) : (
          !error && (
            <div className="mt-10 border border-ink bg-surface px-6 py-14 text-center">
              <Eyebrow>Belum ada portofolio</Eyebrow>
              <p className="mt-3 font-serif text-[28px] leading-tight">
                {category === 'Semua'
                  ? 'Belum ada hasil produksi yang ditayangkan.'
                  : `Belum ada portofolio untuk kategori ${category}.`}
              </p>
              <p className="mx-auto mt-3 max-w-[460px] text-[12px] leading-relaxed text-muted">
                {category === 'Semua'
                  ? 'Tim Ken Konveksi akan menampilkan foto hasil produksi di sini setelah datanya ditambahkan melalui panel admin.'
                  : 'Coba lihat kategori lain atau kembali ke semua portofolio.'}
              </p>
              {category !== 'Semua' && (
                <button
                  type="button"
                  onClick={() => setCategory('Semua')}
                  className="mt-6 inline-flex items-center gap-2 border border-ink px-5 py-2.5 text-[11px] font-semibold transition hover:bg-ink hover:text-surface"
                >
                  Lihat semua portofolio <ArrowRight size={13} />
                </button>
              )}
            </div>
          )
        )}
      </Container>

      {selected && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-night/85 p-4 sm:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selected.title}
            onClick={(event) => event.stopPropagation()}
            className="relative grid max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-ink bg-surface shadow-[8px_8px_0_0_#222] md:grid-cols-[1.15fr_1fr]"
          >
            <button
              type="button"
              autoFocus
              onClick={() => setSelected(null)}
              aria-label="Tutup pratinjau portofolio"
              className="absolute right-3 top-3 z-10 grid h-9 w-9 cursor-pointer place-items-center border border-ink bg-surface text-ink transition hover:bg-ink hover:text-surface"
            >
              <X size={16} />
            </button>

            <div className="relative min-h-[240px] bg-rule md:min-h-[420px]">
              <SafeImage
                src={selected.image_url}
                alt={selected.title}
                fallbackLabel="Foto belum diunggah"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              <span className="w-fit bg-ink px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-surface">
                {selected.category}
              </span>
              <Heading
                as="h3"
                size="text-3xl"
                className="mt-4 pr-10"
              >
                {selected.title}
              </Heading>

              <dl className="mt-5 space-y-2 border-y border-ink py-4 text-[12px]">
                {selected.material_name && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Bahan</dt>
                    <dd className="text-right font-medium">
                      {selected.material_name}
                    </dd>
                  </div>
                )}
                {selected.quantity_pcs ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Jumlah</dt>
                    <dd className="text-right font-medium">
                      {selected.quantity_pcs} pcs
                    </dd>
                  </div>
                ) : null}
                {selected.client_name && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Klien</dt>
                    <dd className="text-right font-medium">
                      {selected.client_name}
                    </dd>
                  </div>
                )}
                {formatDate(selected.created_at) && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">Ditambahkan</dt>
                    <dd className="text-right font-medium">
                      {formatDate(selected.created_at)}
                    </dd>
                  </div>
                )}
              </dl>

              {selected.description && (
                <p className="mt-5 whitespace-pre-line text-[12px] leading-relaxed text-muted">
                  {selected.description}
                </p>
              )}

              <p className="mt-6 text-[11px] leading-relaxed text-muted">
                Tertarik membuat model serupa? Konsultasikan kebutuhanmu ke
                Owner Ken Konveksi lewat WhatsApp atau Tanya Ken.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

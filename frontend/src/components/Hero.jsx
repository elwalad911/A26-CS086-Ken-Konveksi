import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, FileText, ImageOff, MessageCircle, MessageSquare, Shirt } from 'lucide-react'
import { Btn, Doodle } from './ui'
import { HERO_FEATURES } from '../data'
import { useCatalog } from '../context/CatalogContext'
import { priceLabel, waLink } from '../lib/estimate'

const ICONS = { Shirt, MessageSquare, FileText, MessageCircle }

export default function Hero() {
  const { products, loading } = useCatalog()
  const [activeIndex, setActiveIndex] = useState(0)

  const slides = useMemo(() => {
    const featured = products.filter((product) => product.is_featured)
    return (featured.length ? featured : products).slice(0, 4)
  }, [products])

  useEffect(() => {
    setActiveIndex(0)
  }, [slides.length])

  useEffect(() => {
    if (slides.length < 2) return undefined
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [slides.length])

  const product = slides[activeIndex] || slides[0] || null
  const category = product?.cat || 'produk'
  const detailHref = product ? '/produk/' + encodeURIComponent(product.slug) : '#katalog'
  const simulatorHref = product
    ? '/?produk=' + encodeURIComponent(product.slug) + '#simulasi'
    : '#simulasi'
  const whatsappHref = waLink(
    product
      ? 'Halo Owner Ken Konveksi, saya ingin konsultasi tentang ' + product.name + '.'
      : 'Halo Owner Ken Konveksi, saya ingin konsultasi tentang produk.',
  )

  const previous = () => {
    if (slides.length < 2) return
    setActiveIndex((current) => (current - 1 + slides.length) % slides.length)
  }

  const next = () => {
    if (slides.length < 2) return
    setActiveIndex((current) => (current + 1) % slides.length)
  }

  return (
    <section id="beranda" className="relative scroll-mt-24 px-6 pt-6 lg:px-12">
      <div className="relative grid min-h-[640px] overflow-hidden border border-ink bg-gradient-to-br from-night to-night-2 text-white lg:grid-cols-[1.45fr_1fr]">
        <div className="relative z-10 flex flex-col justify-center px-8 py-20 sm:px-12 lg:px-14">

          <h1 className="mt-8 font-serif text-[56px] leading-[0.98] tracking-tight sm:text-[72px]">
            Bikin <em>{category.toLowerCase()}</em>
            <br />komunitas jadi
            <br />lebih gampang.
          </h1>

          <p className="mt-6 max-w-[430px] text-[13px] leading-relaxed text-white/70">
            {product
              ? 'Jelajahi ' + product.name + ', lihat pilihan bahannya, lalu hitung estimasi pesanan berdasarkan katalog Ken Konveksi.'
              : loading
                ? 'Sedang memuat katalog produk Ken Konveksi.'
                : 'Pilih model dan bahan dari katalog, hitung perkiraan harga, lalu kirim pesanan ke Owner.'}
          </p>

          {product && (
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10px] text-white/65">
              <span>{product.name}</span>
              <span>{product.price ? priceLabel(product) : 'Harga melalui simulasi'}</span>
              <span>MOQ {product.min_order} pcs</span>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Btn variant="light" as="a" href={detailHref}>
              Lihat detail produk <ArrowRight size={13} />
            </Btn>
            <Btn variant="ghost" as="a" href={simulatorHref}>
              Simulasikan pesanan <MessageCircle size={13} />
            </Btn>
          </div>

          <div className="mt-8 flex items-center gap-3">
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Produk sebelumnya"
                  onClick={previous}
                  className="grid h-8 w-8 place-items-center border border-white/30 transition hover:bg-white hover:text-ink"
                >
                  <ArrowLeft size={13} />
                </button>
                <div className="flex items-center gap-1.5" aria-label="Pilih produk unggulan">
                  {slides.map((item, index) => (
                    <button
                      key={item.slug}
                      type="button"
                      aria-label={'Tampilkan ' + item.name}
                      aria-current={activeIndex === index ? 'true' : undefined}
                      onClick={() => setActiveIndex(index)}
                      className={'h-1 transition-all ' + (activeIndex === index ? 'w-8 bg-white' : 'w-4 bg-white/30 hover:bg-white/60')}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Produk berikutnya"
                  onClick={next}
                  className="grid h-8 w-8 place-items-center border border-white/30 transition hover:bg-white hover:text-ink"
                >
                  <ArrowRight size={13} />
                </button>
                <span className="font-mono text-[9px] text-white/45">
                  {String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
              </>
            )}
            {slides.length <= 1 && (
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/45">
                {product ? 'Produk dari katalog' : 'Katalog Ken Konveksi'}
              </span>
            )}
          </div>
        </div>

        <div className="relative min-h-[420px] bg-night-2" aria-roledescription="carousel" aria-label="Produk unggulan Ken Konveksi">
          {product?.img ? (
            <img
              key={product.slug}
              src={'/images/' + product.img}
              alt={product.name}
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
            />
          ) : product ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-paper px-8 text-center text-ink">
              <ImageOff size={42} strokeWidth={1.25} />
              <p className="font-serif text-[30px] leading-tight">{product.name}</p>
              <span className="font-mono text-[9px] uppercase tracking-wider text-muted">Foto produk belum tersedia</span>
            </div>
          ) : (
            <img src="/images/hoodie-hero.jpg" alt="Contoh produk Ken Konveksi" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500" />
          )}
          {product?.img || !product ? (
          <div className="absolute inset-0 bg-gradient-to-r from-night via-night/50 to-transparent lg:via-night/20" />
          ) : null}
          <div className="absolute bottom-8 left-6 right-6 flex items-end justify-between gap-4">
            <p className="flex flex-col gap-1 bg-surface px-3 py-2 text-[11px] font-medium text-ink">
              <span className="font-mono text-[9px] uppercase tracking-wider text-muted">
                {product?.slug || 'Ken Konveksi'}
              </span>
              <span>{product?.name || 'Katalog produk custom'}</span>
              {product && <span className="text-[10px] font-normal text-muted">{product.cat} · MOQ {product.min_order} pcs</span>}
            </p>
            {product && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 border border-white/50 bg-night/70 px-3 py-2 text-[10px] font-medium text-white transition hover:bg-white hover:text-ink"
              >
                Tanya Owner
              </a>
            )}
          </div>
        </div>

        <Doodle dark className="left-[52%] top-10 hidden lg:block" />
      </div>

      <div className="relative z-10 mx-6 -mt-14 grid grid-cols-2 border border-ink bg-surface lg:grid-cols-4">
        {HERO_FEATURES.map((feature, index) => {
          const Icon = ICONS[feature.icon]
          return (
            <div key={feature.title} className={'p-6 ' + (index ? 'lg:border-l lg:border-rule' : '') + (index % 2 ? ' border-l border-rule lg:border-l' : '')}>
              <span className="grid h-10 w-10 place-items-center bg-ink text-surface"><Icon size={16} /></span>
              <h3 className="mt-5 text-[13px] font-bold">{feature.title}</h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{feature.text}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

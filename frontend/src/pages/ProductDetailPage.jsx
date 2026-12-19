import { ArrowLeft, ArrowRight, ImageOff, MessageCircle, Star } from 'lucide-react'
import { SIZES } from '../data'
import { priceLabel, rupiah } from '../lib/estimate'
import { useCatalog } from '../context/CatalogContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import KenChat from '../components/KenChat'
import { Container, Eyebrow, Heading, openKen } from '../components/ui'

export default function ProductDetailPage({ productSlug }) {
  const { getProduct, loading } = useCatalog()
  const product = getProduct(productSlug)

  if (loading && !product) {
    return (
      <>
        <Navbar homeBase="/" />
        <main className="min-h-[65vh] px-6 py-24">
          <Container>
            <div className="animate-pulse space-y-4">
              <div className="h-3 w-32 bg-rule" />
              <div className="h-12 w-2/3 bg-rule" />
              <div className="h-64 w-full bg-rule" />
            </div>
          </Container>
        </main>
        <Footer />
      </>
    )
  }

  if (!product) {
    return (
      <>
        <Navbar homeBase="/" />
        <main className="min-h-[65vh] px-6 py-24">
          <Container>
            <Eyebrow>Katalog Ken Konveksi</Eyebrow>
            <Heading className="mt-4">Produk tidak ditemukan.</Heading>
            <p className="mt-4 text-[13px] text-muted">Produk yang diminta tidak tersedia di katalog saat ini.</p>
            <a href="/#katalog" className="mt-8 inline-flex items-center gap-2 bg-ink px-5 py-3 text-[12px] font-semibold text-surface hover:bg-black">
              <ArrowLeft size={14} /> Kembali ke katalog
            </a>
          </Container>
        </main>
        <Footer />
        <KenChat />
      </>
    )
  }

  const materials = product.materials || []
  console.log("🚀 ~ ProductDetailPage ~ product:", product.image_url)
  const categoryPath = '/?kategori=' + encodeURIComponent(product.cat) + '#katalog'

  return (
    <>
      <Navbar homeBase="/" />
      <main className="min-h-[calc(100vh-83px)] pb-20">
        <Container className="pt-5 lg:pt-6">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
            <a href="/#katalog" className="hover:text-ink">Katalog</a>
            <span aria-hidden="true">/</span>
            <a href={categoryPath} className="hover:text-ink">{product.cat}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-ink">{product.name}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
            <figure className="relative min-h-[420px] overflow-hidden border border-rule bg-surface lg:min-h-[620px]">
              {product.image_url ? (
                <>
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-paper px-8 text-center text-muted" role="img" aria-label={'Foto ' + product.name + ' belum tersedia'}>
                  <ImageOff size={40} strokeWidth={1.25} />
                  <span className="font-mono text-[10px] uppercase tracking-wider">Foto produk belum tersedia</span>
                </div>
              )}
              <figcaption className={'absolute bottom-0 left-0 right-0 flex items-end justify-between gap-4 px-5 py-4 font-mono text-[10px] uppercase tracking-[0.12em] sm:px-6 ' + (product.img ? 'text-white' : 'text-ink')}>
                <span>{product.slug} - {product.name}</span>
                {product.is_featured && (
                  <span className="inline-flex items-center gap-1 bg-surface px-2 py-1 text-ink">
                    <Star size={10} fill="currentColor" /> Unggulan
                  </span>
                )}
              </figcaption>
            </figure>

            <section className="flex flex-col">
              <Eyebrow>{product.cat} - {product.slug}</Eyebrow>
              <Heading size="text-5xl sm:text-6xl lg:text-[60px]" className="mt-5">{product.name}</Heading>
              <p className="mt-5 max-w-[580px] text-[14px] leading-[1.8] text-ink/85">
                {product.description || 'Produk ' + product.name + ' dibuat sesuai pesanan.'}
              </p>

              {product.highlights?.length > 0 && (
                <ul className="mt-5 space-y-2 text-[12px] leading-relaxed text-ink/80">
                  {product.highlights.map((highlight) => (
                    <li key={highlight} className="flex gap-2">
                      <span aria-hidden="true" className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink" />
                      {highlight}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-7 border-y border-ink py-5">
                <Eyebrow>Kisaran harga acuan</Eyebrow>
                <p className="mt-2 text-[24px] font-medium leading-tight sm:text-[26px]">
                  {product.price ? priceLabel(product) : 'Hubungi konveksi untuk estimasi'}
                </p>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  Harga ditampilkan berdasarkan tarif bahan yang tersedia di katalog. Estimasi akhir tetap dihitung server sesuai pilihan pesanan.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-3 border border-ink">
                <div className="min-w-0 border-r border-ink px-3 py-4 sm:px-4">
                  <Eyebrow>Min. order</Eyebrow>
                  <p className="mt-1 text-[15px] font-medium sm:text-[16px]">{product.min_order} pcs</p>
                </div>
                <div className="min-w-0 border-r border-ink px-3 py-4 sm:px-4">
                  <Eyebrow>Pengerjaan</Eyebrow>
                  <p className="mt-1 text-[15px] font-medium sm:text-[16px]">{product.estimated_days_min}-{product.estimated_days_max} hari</p>
                </div>
                <div className="min-w-0 px-3 py-4 sm:px-4">
                  <Eyebrow>Ukuran umum</Eyebrow>
                  <p className="mt-1 text-[15px] font-medium sm:text-[16px]">{SIZES[0]} - {SIZES[SIZES.length - 1]}</p>
                </div>
              </div>

              <div className="mt-6">
                <Eyebrow>Pilihan bahan yang tersedia</Eyebrow>
                {materials.length > 0 ? (
                  <div className="mt-2 space-y-2">
                    {materials.map((material) => (
                      <div key={material.code} className="flex items-start justify-between gap-4 border border-ink bg-surface px-4 py-3 sm:px-5">
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium">{material.name}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                            {material.characteristics || material.thickness || 'Informasi bahan belum tersedia.'}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-ink">
                          {material.price ? rupiah(material.price) : 'Hubungi Owner'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 border border-rule bg-surface px-4 py-4 text-[11px] leading-relaxed text-muted">
                    Pilihan bahan belum dicantumkan pada data produk. Hubungi Owner untuk memeriksa ketersediaannya.
                  </p>
                )}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <a
                  href={'/?produk=' + encodeURIComponent(product.slug) + '#simulasi'}
                  className="flex min-h-[54px] items-center justify-center gap-2 bg-ink px-4 py-4 text-center text-[12px] font-semibold text-surface transition hover:bg-black"
                >
                  Simulasikan Pesanan <ArrowRight size={14} />
                </a>
                <button
                  type="button"
                  onClick={() => openKen({ productId: product.slug })}
                  className="flex min-h-[54px] cursor-pointer items-center justify-center gap-2 border border-ink px-4 py-4 text-center text-[12px] font-medium transition hover:bg-surface"
                >
                  Tanya Ken soal produk ini <MessageCircle size={14} />
                </button>
              </div>
              <a href={categoryPath} className="mt-5 inline-flex w-fit items-center gap-2 text-[11px] text-muted transition hover:text-ink">
                <ArrowLeft size={12} /> Kembali ke kategori {product.cat}
              </a>
            </section>
          </div>
        </Container>
      </main>
      <Footer />
      <KenChat />
    </>
  )
}

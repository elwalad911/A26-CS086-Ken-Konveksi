import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react'
import { PRODUCTS, MATERIAL_INFO, MIN_ORDER, PRINT_OPTIONS, SIZES, LEAD_TIMES } from '../data'
import { PRODUCT_DETAILS } from '../data/productDetails'
import { priceLabel, rupiah } from '../lib/estimate'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import KenChat from '../components/KenChat'
import { Container, Eyebrow, Heading, openKen } from '../components/ui'

function getLeadTimeRange() {
  const values = LEAD_TIMES.flatMap((lead) => lead.text.match(/\d+/g)?.map(Number) || [])
  return values.length ? `${Math.min(...values)}–${Math.max(...values)} hari kerja` : 'Dikonfirmasi Owner'
}

export default function ProductDetailPage({ productId }) {
  const product = PRODUCTS.find((item) => item.id === productId)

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

  const detail = PRODUCT_DETAILS[product.id]
  const materialDescription = MATERIAL_INFO[product.material] || 'Informasi bahan dapat dikonfirmasi kepada Owner.'
  const embroidery = PRINT_OPTIONS.find((option) => option.extra > 0)
  const price = product.price ? priceLabel(product) : 'Hubungi konveksi untuk estimasi'
  const categoryPath = `/#katalog`

  return (
    <>
      <Navbar homeBase="/" />
      <main className="min-h-[calc(100vh-83px)] pb-20">
        <Container className="pt-5 lg:pt-6">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
            <a href={categoryPath} className="hover:text-ink">Katalog</a>
            <span aria-hidden="true">/</span>
            <a href={`/?kategori=${encodeURIComponent(product.cat)}#katalog`} className="hover:text-ink">{product.cat}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page" className="text-ink">{product.name}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
            <figure className="relative min-h-[420px] overflow-hidden border border-rule bg-surface lg:min-h-[620px]">
              <img
                src={`/images/${product.img}`}
                alt={product.name}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
              <figcaption className="absolute bottom-0 left-0 right-0 px-5 py-4 font-mono text-[10px] uppercase tracking-[0.12em] text-white sm:px-6">
                {product.id} — {product.name}, {product.material}
              </figcaption>
            </figure>

            <section className="flex flex-col">
              <Eyebrow>{product.cat} · {product.id}</Eyebrow>
              <Heading size="text-5xl sm:text-6xl lg:text-[60px]" className="mt-5">{product.name}</Heading>
              <p className="mt-5 max-w-[580px] text-[14px] leading-[1.8] text-ink/85">{detail?.description || `Produk ${product.name} dibuat sesuai pesanan menggunakan bahan ${product.material}.`}</p>

              <div className="mt-7 border-y border-ink py-5">
                <Eyebrow>Kisaran harga acuan</Eyebrow>
                <p className="mt-2 text-[24px] font-medium leading-tight sm:text-[26px]">{price}</p>
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  {product.price
                    ? 'Tarif mengacu pada data produksi historis dan belum menjadi penawaran final.'
                    : `Tarif ${product.name} belum tersedia di data.`}
                  {embroidery ? ` ${embroidery.label}: +${rupiah(embroidery.extra)}/pcs.` : ''}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-3 border border-ink">
                <div className="min-w-0 border-r border-ink px-3 py-4 sm:px-4">
                  <Eyebrow>Min. order</Eyebrow>
                  <p className="mt-1 text-[15px] font-medium sm:text-[16px]">{MIN_ORDER} pcs</p>
                </div>
                <div className="min-w-0 border-r border-ink px-3 py-4 sm:px-4">
                  <Eyebrow>Pengerjaan</Eyebrow>
                  <p className="mt-1 text-[15px] font-medium sm:text-[16px]">{getLeadTimeRange()}</p>
                </div>
                <div className="min-w-0 px-3 py-4 sm:px-4">
                  <Eyebrow>Ukuran</Eyebrow>
                  <p className="mt-1 text-[15px] font-medium sm:text-[16px]">{SIZES[0]} – {SIZES[SIZES.length - 1]}</p>
                </div>
              </div>

              <div className="mt-6">
                <Eyebrow>Pilihan bahan</Eyebrow>
                <div className="mt-2 flex items-center justify-between gap-4 border border-ink bg-surface px-4 py-4 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-ink">
                      <span className="h-2 w-2 rounded-full bg-ink" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium">{product.material}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{materialDescription}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[9px] text-muted">Bahan katalog</span>
                </div>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <a
                  href={`/?produk=${encodeURIComponent(product.id)}#simulasi`}
                  className="flex min-h-[54px] items-center justify-center gap-2 bg-ink px-4 py-4 text-center text-[12px] font-semibold text-surface transition hover:bg-black"
                >
                  Simulasikan Pesanan <ArrowRight size={14} />
                </a>
                <button
                  type="button"
                  onClick={() => openKen({ productId: product.id })}
                  className="flex min-h-[54px] cursor-pointer items-center justify-center gap-2 border border-ink px-4 py-4 text-center text-[12px] font-medium transition hover:bg-surface"
                >
                  Tanya Ken soal produk ini <MessageCircle size={14} />
                </button>
              </div>
              <a href={categoryPath} className="mt-5 inline-flex w-fit items-center gap-2 text-[11px] text-muted transition hover:text-ink">
                <ArrowLeft size={12} /> Kembali ke katalog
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

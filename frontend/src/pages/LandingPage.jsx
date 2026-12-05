import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Categories from '../components/Categories'
import Highlights from '../components/Highlights'
import Catalog from '../components/Catalog'
import Simulator from '../components/Simulator'
import HowTo from '../components/HowTo'
import Reviews from '../components/Reviews'
import Faq from '../components/Faq'
import Footer from '../components/Footer'
import KenChat from '../components/KenChat'
import { scrollToId } from '../components/ui'
import { PRODUCTS, CATEGORY_COUNTS } from '../data'

function getInitialCategory() {
  const value = new URLSearchParams(window.location.search).get('kategori')
  return value && (value in CATEGORY_COUNTS) ? value : 'Semua'
}

function getInitialProduct() {
  const value = new URLSearchParams(window.location.search).get('produk')
  return PRODUCTS.some((product) => product.id === value) ? value : 'PR027'
}

export default function LandingPage() {
  const [category, setCategory] = useState(getInitialCategory)
  const [productId, setProductId] = useState(getInitialProduct)

  // Tautan dari halaman detail membawa pengguna langsung ke bagian simulator.
  useEffect(() => {
    if (window.location.hash !== '#simulasi') return
    const timer = window.setTimeout(() => scrollToId('simulasi'), 0)
    return () => window.clearTimeout(timer)
  }, [])

  // Pilih produk dari kategori -> isi simulator lalu gulir ke sana.
  const pickProduct = (id) => { setProductId(id); scrollToId('simulasi') }
  // "Mulai kustom" pada kartu kategori -> pilih produk pertama kategori itu.
  const startCategory = (cat) => {
    const firstProduct = PRODUCTS.find((product) => product.cat === cat)
    if (firstProduct) pickProduct(firstProduct.id)
  }

  return (
    <>
      <Navbar onCategory={setCategory} />
      <main>
        <Hero />
        <Categories onStart={startCategory} />
        <Highlights />
        <Catalog category={category} onCategory={setCategory} />
        <Simulator productId={productId} onProduct={setProductId} />
        <HowTo />
        <Reviews />
        <Faq />
      </main>
      <Footer />
      <KenChat />
    </>
  )
}

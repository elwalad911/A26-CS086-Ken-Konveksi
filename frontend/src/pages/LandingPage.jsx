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
import { useCatalog } from '../context/CatalogContext'

const DEFAULT_CATEGORY = 'Semua'

function getInitialCategory() {
  return new URLSearchParams(window.location.search).get('kategori') || DEFAULT_CATEGORY
}

function getInitialProduct() {
  return new URLSearchParams(window.location.search).get('produk') || ''
}

export default function LandingPage() {
  const { products, categoryCounts, loading, getProduct } = useCatalog()
  const [category, setCategory] = useState(getInitialCategory)
  const [productSlug, setProductSlug] = useState(getInitialProduct)

  // Validasi parameter URL setelah katalog termuat (dari server atau fallback).
  useEffect(() => {
    if (loading) return
    if (category !== DEFAULT_CATEGORY && !(category in categoryCounts)) {
      setCategory(DEFAULT_CATEGORY)
    }
    if (!getProduct(productSlug)) {
      setProductSlug(products[0]?.slug ?? '')
    }
  }, [loading, category, categoryCounts, getProduct, productSlug, products])

  // Tautan dari halaman detail membawa pengguna langsung ke bagian simulator.
  useEffect(() => {
    if (window.location.hash !== '#simulasi') return
    const timer = window.setTimeout(() => scrollToId('simulasi'), 0)
    return () => window.clearTimeout(timer)
  }, [])

  // Pilih produk dari kategori -> isi simulator lalu gulir ke sana.
  const pickProduct = (slug) => {
    setProductSlug(slug)
    scrollToId('simulasi')
  }

  // "Mulai kustom" pada kartu kategori -> pilih produk pertama kategori itu.
  const startCategory = (label) => {
    const firstProduct = products.find((product) => product.cat === label)
    if (firstProduct) pickProduct(firstProduct.slug)
  }

  return (
    <>
      <Navbar onCategory={setCategory} />
      <main>
        <Hero />
        <Categories onStart={startCategory} />
        <Highlights />
        <Catalog category={category} onCategory={setCategory} />
        <Simulator productSlug={productSlug} onProduct={setProductSlug} />
        <HowTo />
        <Reviews />
        <Faq />
      </main>
      <Footer />
      <KenChat />
    </>
  )
}

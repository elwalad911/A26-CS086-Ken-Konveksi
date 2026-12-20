import { useEffect, useState } from 'react'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Categories from '../components/Categories'
import Highlights from '../components/Highlights'
import Catalog from '../components/Catalog'
import Portfolio from '../components/Portfolio'
import Simulator from '../components/Simulator'
import HowTo from '../components/HowTo'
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

function getInitialSearch() {
  return new URLSearchParams(window.location.search).get('q') || ''
}

export default function LandingPage() {
  const { products, categoryCounts, loading, getProduct } = useCatalog()
  const [category, setCategory] = useState(getInitialCategory)
  const [productSlug, setProductSlug] = useState(getInitialProduct)
  const [searchQuery, setSearchQuery] = useState(getInitialSearch)

  useEffect(() => {
    if (loading) return
    if (category !== DEFAULT_CATEGORY && !(category in categoryCounts)) {
      const match = Object.keys(categoryCounts).find(
        (key) => key.toLowerCase() === String(category).toLowerCase(),
      )
      setCategory(match ?? DEFAULT_CATEGORY)
    }
    if (productSlug && !getProduct(productSlug)) {
      setProductSlug(products[0]?.slug ?? '')
    }
  }, [loading, category, categoryCounts, getProduct, productSlug, products])

  useEffect(() => {
    const hash = window.location.hash
    if (!['#simulasi', '#katalog', '#portofolio'].includes(hash)) return
    const target = hash.slice(1)
    const timer = window.setTimeout(() => scrollToId(target), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const startCategory = (label) => {
    setCategory(label)
    setSearchQuery('')
    scrollToId('katalog')
  }

  return (
    <>
      <Navbar
        onCategory={setCategory}
        onSearch={setSearchQuery}
        searchQuery={searchQuery}
      />
      <main>
        <Hero />
        <Categories onStart={startCategory} />
        <Highlights />
        <Catalog
          category={category}
          onCategory={setCategory}
          searchQuery={searchQuery}
          onSearch={setSearchQuery}
        />
        <Portfolio />
        <Simulator productSlug={productSlug} onProduct={setProductSlug} />
        <HowTo />
        <Faq />
      </main>
      <Footer />
      <KenChat />
    </>
  )
}

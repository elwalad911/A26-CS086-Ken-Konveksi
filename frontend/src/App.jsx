import { CatalogProvider } from './context/CatalogContext'
import LandingPage from './pages/LandingPage'
import ProductDetailPage from './pages/ProductDetailPage'

// Tautan lama memakai kode PR0xx. Arahkan ke slug kanonik dataset DS agar
// navigasi/URL yang sudah beredar tidak langsung menjadi 404.
const LEGACY_PRODUCT_SLUGS = {
  PR029: 'kemeja-american-drill-pdh',
  PR027: 'kemeja-american-drill-lengan-panjang',
  PR030: 'jaket-fleece-hoodie',
  PR009: 'jaket-parachute-windbreaker',
}

export default function App() {
  const pathname = window.location.pathname

  const match = pathname.match(/^\/produk\/([^/]+)\/?$/)
  if (match) {
    const requested = decodeURIComponent(match[1])
    const slug = LEGACY_PRODUCT_SLUGS[requested] ?? requested
    return (
      <CatalogProvider>
        <ProductDetailPage productSlug={slug} />
      </CatalogProvider>
    )
  }

  return (
    <CatalogProvider>
      <LandingPage />
    </CatalogProvider>
  )
}

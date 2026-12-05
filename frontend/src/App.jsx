import LandingPage from './pages/LandingPage'
import ProductDetailPage from './pages/ProductDetailPage'

// Tautan lama memakai kode PR0xx. Arahkan ke slug kanonik backend agar
// navigasi/URL yang sudah beredar tidak langsung menjadi 404.
const LEGACY_PRODUCT_SLUGS = {
  PR029: 'kemeja-pdh',
  PR027: 'kemeja-pdl',
  PR030: 'hoodie',
  PR009: 'jaket-varsity',
}

export default function App() {
  const match = window.location.pathname.match(/^\/produk\/([^/]+)\/?$/)

  if (match) {
    const requested = decodeURIComponent(match[1])
    const slug = LEGACY_PRODUCT_SLUGS[requested] ?? requested
    return <ProductDetailPage productSlug={slug} />
  }

  return <LandingPage />
}

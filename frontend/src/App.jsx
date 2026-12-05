import LandingPage from './pages/LandingPage'
import ProductDetailPage from './pages/ProductDetailPage'

export default function App() {
  const match = window.location.pathname.match(/^\/produk\/([^/]+)\/?$/)

  if (match) {
    return <ProductDetailPage productId={decodeURIComponent(match[1])} />
  }

  return <LandingPage />
}

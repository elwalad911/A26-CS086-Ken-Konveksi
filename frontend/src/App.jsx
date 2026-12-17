import { Suspense, lazy } from 'react'
import { CatalogProvider } from './context/CatalogContext'
import LandingPage from './pages/LandingPage'
import ProductDetailPage from './pages/ProductDetailPage'

const DashboardApp = lazy(() => import('@dashboard/DashboardApp'))

// Tautan lama memakai kode PR0xx. Arahkan ke slug kanonik backend agar
// navigasi/URL yang sudah beredar tidak langsung menjadi 404.
const LEGACY_PRODUCT_SLUGS = {
  PR029: 'kemeja-pdh',
  PR027: 'kemeja-pdl',
  PR030: 'hoodie',
  PR009: 'jaket-varsity',
}

export default function App() {
  const pathname = window.location.pathname

  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    return (
      <Suspense
        fallback={
          <div className="grid min-h-screen place-items-center bg-paper font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
            Memuat Dashboard...
          </div>
        }
      >
        <DashboardApp initialPath={pathname} />
      </Suspense>
    )
  }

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

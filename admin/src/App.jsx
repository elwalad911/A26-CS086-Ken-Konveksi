import { useEffect } from 'react'
import Layout from './components/Layout'
import { ToastProvider } from './components/ui'
import { AuthProvider, useAuth } from './lib/auth'
import { CatalogProvider } from './context/CatalogContext'
import { navigate, useRoute } from './lib/router'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import OrdersPage from './pages/OrdersPage'
import ProductsPage from './pages/ProductsPage'
import ProductFormPage from './pages/ProductFormPage'
import FabricsPage from './pages/FabricsPage'
import PortfolioPage from './pages/PortfolioPage'
import AnalyticsPage from './pages/AnalyticsPage'

const ROUTES = {
  '/': { page: DashboardPage, title: 'Dashboard' },
  '/orders': { page: OrdersPage, title: 'Pesanan' },
  '/products': { page: ProductsPage, title: 'Produk' },
  '/products/new': { page: ProductFormPage, title: 'Tambah Produk' },
  '/products/edit': { page: ProductFormPage, title: 'Edit Produk' },
  '/fabrics': { page: FabricsPage, title: 'Bahan' },
  '/portfolio': { page: PortfolioPage, title: 'Portofolio' },
  '/analytics': { page: AnalyticsPage, title: 'Analisis Usaha' },
}

// Rute lama diarahkan ke nama baru agar bookmark admin tetap berfungsi.
const LEGACY_REDIRECTS = {
  '/our-work': '/portfolio',
}

function Router() {
  const { user, loading } = useAuth()
  const { path, params } = useRoute()
  const route = ROUTES[path]

  useEffect(() => {
    if (loading) return
    if (user && LEGACY_REDIRECTS[path]) {
      navigate(LEGACY_REDIRECTS[path])
      return
    }
    if (!user && path !== '/login') navigate('/login?next=' + encodeURIComponent(path))
    else if (user && path === '/login') navigate(params.get('next') || '/')
    else if (user && !route) navigate('/')
  }, [loading, user, path]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.title = `${path === '/login' ? 'Masuk' : route?.title || 'Admin'} — Admin Ken Konveksi`
  }, [path, route])

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
        Memeriksa sesi...
      </div>
    )
  }

  if (path === '/login') return user ? null : <LoginPage next={params.get('next') || '/'} />
  if (!user || !route) return null

  const Page = route.page
  return (
    <CatalogProvider>
      <Layout path={path}>
        <Page key={path + params.toString()} params={params} />
      </Layout>
    </CatalogProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router />
      </ToastProvider>
    </AuthProvider>
  )
}

/* Katalog & bahan dari backend (GET /products, GET /fabrics).
   Bila backend offline, memakai snapshot kanonik yang sama dengan frontend. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchFabrics, fetchHealth, fetchProducts } from '../lib/api'
import {
  CATEGORY_LABELS,
  FALLBACK_FABRICS,
  FALLBACK_PRODUCTS,
  PRINT_METHODS,
  productImage,
} from '../data/fallbackCatalog'

const CatalogContext = createContext(null)

function mapProduct(product) {
  const compatible = product.compatible_fabrics ?? product.compatibleFabrics ?? []
  const fabricPrices = product.fabric_prices ?? product.fabricPrices ?? {}
  const prices = compatible.map((c) => fabricPrices[c]).filter((p) => typeof p === 'number' && p > 0)
  const lowest = prices.length ? Math.min(...prices) : Number(product.base_price ?? 0)
  const highest = prices.length ? Math.max(...prices) : lowest
  const category = String(product.category ?? '').toLowerCase()
  const label = CATEGORY_LABELS[category] ?? category
  const rawImageUrl = typeof product.image_url === 'string' ? product.image_url.trim() : ''
  const resolvedImg = rawImageUrl || import.meta.env.BASE_URL + 'images/' + productImage(product.slug, label)
  return {
    id: product.id ?? null,
    slug: product.slug,
    name: product.name,
    category,
    cat: label,
    description: product.description ?? '',
    price: lowest > 0 ? [lowest, highest] : null,
    min_order: Number(product.min_order ?? product.moq ?? 12),
    compatible_fabrics: compatible,
    fabric_prices: fabricPrices,
    default_print_method: product.default_print_method ?? product.defaultPrintMethod ?? 'polos',
    supports_long_sleeve: Boolean(product.supports_long_sleeve ?? product.supportsLongSleeve),
    long_sleeve_surcharge: Number(product.long_sleeve_surcharge ?? product.longSleeveSurcharge ?? 0),
    supports_zipper: Boolean(product.supports_zipper ?? product.supportsZipper),
    estimated_days_min: Number(product.estimated_days_min ?? product.estimatedDaysMin ?? 7),
    estimated_days_max: Number(product.estimated_days_max ?? product.estimatedDaysMax ?? 14),
    highlights: Array.isArray(product.highlights) ? product.highlights : [],
    aliases: Array.isArray(product.aliases) ? product.aliases : [],
    is_featured: Boolean(product.is_featured),
    image_url: rawImageUrl,
    gallery: Array.isArray(product.gallery) ? product.gallery : [],
    img: resolvedImg,
  }
}

export function CatalogProvider({ children }) {
  const [state, setState] = useState({
    products: [],
    fabrics: [],
    status: 'loading', // loading | online | offline
    error: '',
    health: null,
  })

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading', error: '' }))
    try {
      const [products, fabrics] = await Promise.all([fetchProducts(), fetchFabrics()])
      const health = await fetchHealth().catch(() => null)
      setState({ products: products.map(mapProduct), fabrics, status: 'online', error: '', health })
    } catch (error) {
      setState({
        products: FALLBACK_PRODUCTS.map(mapProduct),
        fabrics: FALLBACK_FABRICS,
        status: 'offline',
        error: error?.message || 'Backend tidak dapat dihubungi.',
        health: null,
      })
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const value = useMemo(() => {
    const fabricByCode = Object.fromEntries(state.fabrics.map((f) => [f.code, f]))
    return {
      ...state,
      reload: load,
      fabricByCode,
      printMethods: PRINT_METHODS,
      getProduct: (slug) => state.products.find((p) => p.slug === slug) || null,
    }
  }, [state, load])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export const useCatalog = () => useContext(CatalogContext)

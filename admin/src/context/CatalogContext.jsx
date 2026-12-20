/* Katalog & bahan dari backend (GET /products, GET /fabrics).
   Bila backend offline, memakai snapshot kanonik yang sama dengan frontend. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchFabrics, fetchHealth, fetchProducts } from '../lib/api'
import {
  CATEGORY_LABELS,
  FALLBACK_FABRICS,
  FALLBACK_PRODUCTS,
  PRINT_METHODS,
  isUsableImageUrl,
  resolveProductImage,
} from '../data/fallbackCatalog'

const CatalogContext = createContext(null)

function mapProduct(product) {
  const compatible = product.compatible_fabrics ?? product.compatibleFabrics ?? []
  const fabricPrices = product.fabric_prices ?? product.fabricPrices ?? {}
  const prices = compatible.map((c) => fabricPrices[c]).filter((p) => typeof p === 'number' && p > 0)
  const lowest = prices.length ? Math.min(...prices) : Number(product.base_price ?? product.basePrice ?? 0)
  const highest = prices.length ? Math.max(...prices) : lowest
  const category = String(product.category ?? '').toLowerCase()
  const label = CATEGORY_LABELS[category] ?? product.category_name ?? category
  const rawImageUrl = typeof product.image_url === 'string' ? product.image_url.trim() : ''
  const imageUrl = isUsableImageUrl(rawImageUrl) ? rawImageUrl : ''
  return {
    id: product.id ?? null,
    product_code: product.product_code ?? product.productCode ?? null,
    slug: product.slug,
    name: product.name,
    category,
    cat: label,
    model: product.model ?? '',
    material: product.material ?? product.material_name ?? '',
    material_code: product.material_code ?? compatible[0] ?? '',
    description: product.description ?? '',
    image_url: imageUrl,
    price: lowest > 0 ? [lowest, highest] : null,
    base_price: Number(product.base_price ?? product.basePrice ?? 0),
    min_order: Number(product.min_order ?? product.moq ?? 12),
    compatible_fabrics: compatible,
    fabric_prices: fabricPrices,
    recommended_fabrics: product.recommended_fabrics ?? [],
    default_print_method: product.default_print_method ?? product.defaultPrintMethod ?? 'polos',
    estimated_days_min: Number(product.estimated_days_min ?? product.estimatedDaysMin ?? 14),
    estimated_days_max: Number(product.estimated_days_max ?? product.estimatedDaysMax ?? 21),
    highlights: Array.isArray(product.highlights) ? product.highlights : [],
    aliases: Array.isArray(product.aliases) ? product.aliases : [],
    pricing_status: product.pricing_status ?? null,
    is_featured: Boolean(product.is_featured),
    img: resolveProductImage({ ...product, image_url: imageUrl }),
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
      getProduct: (slug) => state.products.find((p) => p.slug === slug || p.product_code === slug) || null,
    }
  }, [state, load])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export const useCatalog = () => useContext(CatalogContext)

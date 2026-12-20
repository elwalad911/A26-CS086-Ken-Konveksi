import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { fetchFabrics, fetchProducts } from '../lib/api'
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CATEGORY_TEXT,
  FALLBACK_FABRICS,
  FALLBACK_PRODUCTS,
  PRINT_METHODS,
  isUsableImageUrl,
  resolveCategoryImage,
  resolveProductImage,
} from '../data/fallbackCatalog'

const CatalogContext = createContext(null)

function mapFabric(fabric) {
  return {
    ...fabric,
    code: fabric.code,
    name: fabric.name,
    characteristics: fabric.characteristics ?? '',
    thickness: fabric.thickness ?? '',
    category_suitability: fabric.category_suitability ?? [],
  }
}

function mapProduct(product, fabricByCode) {
  const compatible = product.compatible_fabrics ?? []
  const fabricPrices = product.fabric_prices ?? {}
  const pricingOptions = Array.isArray(product.pricing_options)
    ? product.pricing_options
    : []

  const optionPrices = pricingOptions
    .flatMap((option) => [
      Number(option.min_unit_price),
      Number(option.max_unit_price),
    ])
    .filter((price) => Number.isFinite(price) && price > 0)
  const fabricPriceList = compatible
    .map((code) => fabricPrices[code])
    .filter((price) => typeof price === 'number' && price > 0)
  const priceValues = optionPrices.length ? optionPrices : fabricPriceList

  const lowest = priceValues.length
    ? Math.min(...priceValues)
    : Number(product.base_price ?? 0)
  const highest = priceValues.length ? Math.max(...priceValues) : lowest
  const category = String(product.category ?? '').toLowerCase()
  const categoryLabel =
    CATEGORY_LABELS[category] ?? product.category_name ?? product.category ?? ''

  const materials = compatible.map((code) => ({
    code,
    name: fabricByCode[code]?.name ?? code,
    characteristics: fabricByCode[code]?.characteristics ?? '',
    thickness: fabricByCode[code]?.thickness ?? '',
    best_for: fabricByCode[code]?.best_for ?? '',
    price: fabricPrices[code] ?? null,
  }))

  const rawImageUrl =
    typeof product.image_url === 'string' ? product.image_url.trim() : ''
  const imageUrl = isUsableImageUrl(rawImageUrl) ? rawImageUrl : ''
  const pricingStatus =
    product.pricing_status ?? pricingOptions[0]?.status_rule ?? null
  const hasUnconfirmedPricing = pricingOptions.some(
    (option) => option.requires_confirmation ?? option.status_rule !== 'terkunci',
  )

  return {
    id: product.id ?? product.slug,
    product_code: product.product_code ?? null,
    slug: product.slug,
    name: product.name,
    category,
    cat: categoryLabel,
    model: product.model ?? '',
    description: product.description ?? '',
    material:
      product.material ??
      (materials.map((material) => material.name).join(', ') ||
        'Bahan sesuai katalog'),
    material_code: product.material_code ?? compatible[0] ?? '',
    materials,
    price: lowest > 0 ? [lowest, highest] : null,
    base_price: Number(product.base_price ?? lowest ?? 0),
    min_order: Number(product.min_order ?? product.moq ?? 12),
    compatible_fabrics: compatible,
    fabric_prices: fabricPrices,
    pricing_options: pricingOptions,
    pricing_status: pricingStatus,
    has_unconfirmed_pricing: hasUnconfirmedPricing,
    service_types:
      product.service_types ??
      [...new Set(pricingOptions.map((option) => option.service_type))],
    default_print_method: product.default_print_method ?? 'polos',
    supports_long_sleeve: Boolean(product.supports_long_sleeve),
    supports_zipper: Boolean(product.supports_zipper),
    estimated_days_min: Number(product.estimated_days_min ?? 14),
    estimated_days_max: Number(product.estimated_days_max ?? 21),
    highlights: Array.isArray(product.highlights) ? product.highlights : [],
    aliases: Array.isArray(product.aliases) ? product.aliases : [],
    image_url: imageUrl,
    is_featured: Boolean(product.is_featured),
    img: resolveProductImage({ ...product, image_url: imageUrl }),
    source: 'server',
  }
}

export function CatalogProvider({ children }) {
  const [state, setState] = useState({
    products: [],
    fabrics: [],
    loading: true,
    usingFallback: false,
    error: '',
  })

  const load = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }))

    const [productsResult, fabricsResult] = await Promise.allSettled([
      fetchProducts(),
      fetchFabrics(),
    ])

    const productsOk =
      productsResult.status === 'fulfilled' && productsResult.value.length > 0
    const fabricsOk =
      fabricsResult.status === 'fulfilled' && fabricsResult.value.length > 0
    const usingFallback = !productsOk || !fabricsOk

    const rawFabrics = fabricsOk ? fabricsResult.value : FALLBACK_FABRICS
    const rawProducts = productsOk ? productsResult.value : FALLBACK_PRODUCTS

    const fabrics = rawFabrics.map(mapFabric)
    const fabricByCode = Object.fromEntries(
      fabrics.map((fabric) => [fabric.code, fabric]),
    )
    const products = rawProducts.map((product) =>
      mapProduct(product, fabricByCode),
    )

    setState({
      products,
      fabrics,
      loading: false,
      usingFallback,
      error: usingFallback
        ? 'Server katalog tidak dapat dihubungi. Menampilkan data cadangan offline.'
        : '',
    })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const value = useMemo(() => {
    const counts = { Semua: state.products.length }
    state.products.forEach((product) => {
      counts[product.cat] = (counts[product.cat] ?? 0) + 1
    })

    const categories = CATEGORY_ORDER.filter((label) => counts[label]).map(
      (label) => ({
        name: label,
        label,
        models: counts[label],
        count: counts[label],
        text: CATEGORY_TEXT[label] ?? '',
        img: resolveCategoryImage(label),
      }),
    )

    const materialInfo = Object.fromEntries(
      state.fabrics.map((fabric) => [fabric.name, fabric.characteristics]),
    )

    return {
      ...state,
      categories,
      categoryCounts: counts,
      materialInfo,
      printMethods: PRINT_METHODS,
      getProduct: (slugOrCode) => {
        const needle = String(slugOrCode ?? '').trim().toLowerCase()
        if (!needle) return null
        return (
          state.products.find(
            (product) =>
              product.slug === needle ||
              String(product.product_code ?? '').toLowerCase() === needle ||
              (product.aliases ?? []).some(
                (alias) => String(alias).toLowerCase() === needle,
              ),
          ) ?? null
        )
      },
      getFabric: (code) =>
        state.fabrics.find((fabric) => fabric.code === code) ?? null,
      refresh: load,
    }
  }, [state, load])

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  )
}

export function useCatalog() {
  const context = useContext(CatalogContext)
  if (!context) {
    throw new Error('useCatalog harus dipakai di dalam CatalogProvider')
  }
  return context
}

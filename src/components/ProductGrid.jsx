import { useState, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useInView } from '../hooks/useInView'
import { products } from '../data/products'
import { useAdminData } from '../admin/AdminDataContext'
import ProductCard from './ProductCard'
import { getLocaleFromPath, localizedPath } from '../config/locales'

export default function ProductGrid({
  title = 'Featured Collection',
  subtitle = '',
  subtitleItalic = false,
  items,
  products: productsProp,
  limit,
  showViewAll = false,
  id = 'shop-products',
  compactTop = false,
  showOnLoad = false,
  showToolbar = true,
  isFeaturedCollection = false,
}) {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const [ref, isVisible] = useInView()
  const [sortBy, setSortBy] = useState('featured')

  let admin = null
  try {
    admin = useAdminData()
  } catch (e) {
    // Outside admin context
  }

  const adminProducts = admin?.products || null
  const deletedSet = useMemo(() => {
    return new Set((admin?.deletedProductIds || []).map((x) => String(x).toUpperCase()))
  }, [admin?.deletedProductIds])

  const rawBaseProducts = items ?? productsProp ?? null

  const baseProducts = useMemo(() => {
    const liveCatalog = (adminProducts && adminProducts.length > 0) ? adminProducts : products
    const liveById = new Map()
    const liveByCode = new Map()
    const liveBySku = new Map()

    liveCatalog.forEach((p) => {
      const pId = String(p.id)
      const pCode = (p.code || '').toUpperCase()
      const pSku = (p.sku || '').toUpperCase()
      liveById.set(pId, p)
      if (pCode) liveByCode.set(pCode, p)
      if (pSku) liveBySku.set(pSku, p)
    })

    // If specific items were passed
    let sourceList = rawBaseProducts
    if (!sourceList) {
      sourceList = liveCatalog
    }

    const mergedList = sourceList.map((p) => {
      const pId = String(p.id)
      const pCode = (p.code || '').toUpperCase()
      const pSku = (p.sku || '').toUpperCase()
      const live = liveById.get(pId) || (pCode && liveByCode.get(pCode)) || (pSku && liveBySku.get(pSku))
      if (live) {
        return {
          ...p,
          ...live,
          name: live.name || p.name,
          price: live.price || p.price,
          description: live.description || p.description,
          images: (live.images && live.images.length > 0) ? live.images : p.images,
          image: live.images?.[0] || live.image || p.image,
          code: live.code || p.code,
          sku: live.sku || p.sku,
          categorySlug: live.categorySlug || p.categorySlug,
          designNumber: live.designNumber || p.designNumber,
          status: live.status || p.status,
        }
      }
      return p
    })

    // If items were NOT passed (i.e. default full catalog), include newly created products from admin
    let fullList = mergedList
    if (!rawBaseProducts && adminProducts) {
      const existingIds = new Set(mergedList.map((p) => String(p.id)))
      const extraCustom = adminProducts.filter((ap) => !existingIds.has(String(ap.id)))
      fullList = [...mergedList, ...extraCustom]
    }

    // Filter out deleted products and inactive products
    return fullList.filter((p) => {
      const pId = String(p.id || '').toUpperCase()
      const pCode = String(p.code || p.sku || '').toUpperCase()
      if (deletedSet.has(pId) || (pCode && deletedSet.has(pCode))) return false
      if (p.status && p.status !== 'Active') return false
      return true
    })
  }, [rawBaseProducts, adminProducts, deletedSet])
  const isVisibleNow = showOnLoad || isVisible
  const isFeatured = Boolean(isFeaturedCollection) || (Boolean(title) && (title.toLowerCase().includes("featured") || title.toLowerCase().includes("best seller"))) || id === "best-sellers"

  const sortedProducts = useMemo(() => {
    const customItems = baseProducts.filter(p => p.id?.toString().includes('customised') || p.id?.toString().includes('custom-design'))
    const standardItems = baseProducts.filter(p => !p.id?.toString().includes('customised') && !p.id?.toString().includes('custom-design'))

    const list = [...standardItems]
    if (sortBy === 'a-z') {
      list.sort((a, b) => a.name.localeCompare(b.name))
    } else if (sortBy === 'z-a') {
      list.sort((a, b) => b.name.localeCompare(a.name))
    } else if (sortBy === 'price-low') {
      list.sort((a, b) => {
        const pA = parseFloat(String(a.price || '').replace(/[^0-9.]/g, '')) || 999999
        const pB = parseFloat(String(b.price || '').replace(/[^0-9.]/g, '')) || 999999
        return pA - pB
      })
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => {
        const pA = parseFloat(String(a.price || '').replace(/[^0-9.]/g, '')) || 0
        const pB = parseFloat(String(b.price || '').replace(/[^0-9.]/g, '')) || 0
        return pB - pA
      })
    }
    return [...list, ...customItems]
  }, [baseProducts, sortBy])

  const displayProducts = sortedProducts.slice(0, limit ?? undefined)

  const spacing = compactTop
    ? 'pt-3 pb-8 sm:pt-5 sm:pb-12'
    : 'py-6 sm:py-16'

  // Show toolbar when viewing full category or multiple products
  const shouldShowToolbar = showToolbar && baseProducts.length > 3 && !limit

  return (
    <section id={id} className={`scroll-mt-24 bg-paperstory-cream ${spacing}`}>
      <div ref={ref} className={`mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 fade-in-up ${isVisibleNow ? 'visible' : ''}`}>
        {/* Section Header */}
        <div className={`text-center ${compactTop ? 'mb-4 sm:mb-7' : 'mb-6 sm:mb-10'}`}>
          <h2 className="heading-brand mb-1.5 text-2xl font-semibold sm:mb-3 sm:text-4xl">{title}</h2>
          {subtitle && (
            <p
              className={`mx-auto max-w-xl text-xs text-paperstory-ink/75 sm:text-base ${
                subtitleItalic ? 'font-serif italic' : ''
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>

        {/* Pocket of Beige Style Collection Toolbar: Product Count & Sort */}
        {shouldShowToolbar && (
          <div className="mb-4 sm:mb-6 flex items-center justify-between border-b border-paperstory-maroon/15 pb-3 px-1 text-xs text-paperstory-ink/80">
            <span className="font-sans font-medium text-[11px] sm:text-xs tracking-wider uppercase text-paperstory-maroon/80">
              {displayProducts.length} {displayProducts.length === 1 ? 'Design' : 'Designs'}
            </span>

            <div className="flex items-center gap-2">
              <label htmlFor="grid-sort" className="hidden sm:inline font-sans text-xs text-paperstory-ink/70">
                Sort by:
              </label>
              <select
                id="grid-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-full border border-paperstory-maroon/20 bg-white px-3 py-1 text-xs font-medium text-paperstory-ink focus:border-paperstory-maroon focus:outline-hidden cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="a-z">Alphabetically, A-Z</option>
                <option value="z-a">Alphabetically, Z-A</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>
        )}

        {/* 2-Column Mobile Grid, 3-Column Tablet, 4-Column Desktop (Shopify / Pocket of Beige Standard) */}
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-5 sm:gap-x-4 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4">
          {displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} inFeaturedCollection={isFeatured} />
          ))}
        </div>

        {showViewAll && (
          <div className="mt-8 text-center sm:mt-12">
            <Link
              to={localizedPath(activeLocale, '/shop')}
              className="gradient-btn inline-flex rounded-full px-8 py-3 text-xs sm:text-sm font-semibold text-white uppercase tracking-wider shadow-md hover:opacity-95 transition"
            >
              View All Products
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}

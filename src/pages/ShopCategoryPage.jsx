import { useState, useEffect, useMemo } from 'react'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import CountryBanner from '../components/CountryBanner'
import ProductGrid from '../components/ProductGrid'
import QuickViewModal from '../components/QuickViewModal'
import CategoryFilterPills from '../components/CategoryFilterPills'
import SubcategoryPills from '../components/SubcategoryPills'
import TypePills from '../components/TypePills'
import WebsiteInviteSlider from '../components/WebsiteInviteSlider'
import WeddingPricingBanner from '../components/WeddingPricingBanner'
import Seo from '../components/Seo'
import { useStoreCatalog } from '../admin/AdminDataContext'
import { getLocaleFromPath, isRegionalHubPath, localizedPath } from '../config/locales'
import { useRegionLocation } from '../context/LocationContext'
import {
  getCategoryBySlug,
  getProductsByCategory,
  getSubcategory,
  getType,
  normalizeCategorySlug,
  normalizeSubcategorySlug,
  products,
} from '../data/products'
import {
  buildBreadcrumbSchema,
  buildCategoryFaqSchema,
  buildCollectionPageSchema,
  categorySeo,
  getCountrySeo,
  shopPath,
} from '../utils/seo'
import CategoryFaqSection from '../components/CategoryFaqSection'

export default function ShopCategoryPage() {
  const { category, subcategory, type } = useParams()
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const { detectedCountry } = useRegionLocation()
  const countryInfo = activeLocale?.country ? getCountrySeo(activeLocale.country) : null
  const [searchParams, setSearchParams] = useSearchParams()
  const codeParam = searchParams.get('code') || searchParams.get('item') || searchParams.get('design')
  const [autoProduct, setAutoProduct] = useState(null)

  const { products: activeProducts } = useStoreCatalog()
  const normalizedCategory = normalizeCategorySlug(category)
  const normalizedSub = subcategory ? normalizeSubcategorySlug(subcategory) : null

  if (
    category !== normalizedCategory ||
    (subcategory && subcategory !== normalizedSub)
  ) {
    const parts = ['/shop', normalizedCategory]
    if (normalizedSub) parts.push(normalizedSub)
    if (type) parts.push(type)
    return <Navigate to={`${localizedPath(activeLocale, parts.join('/'))}#shop-products`} replace />
  }

  const cat = getCategoryBySlug(category)
  const sub = getSubcategory(cat, subcategory)
  const occasion = getType(sub, type)
  const categoryProducts = useMemo(() => {
    return getProductsByCategory(
      category,
      subcategory || null,
      type || null,
      activeProducts
    )
  }, [category, subcategory, type, activeProducts])
  const isWebsiteInvitation = sub?.slug === 'website-invitation'

  useEffect(() => {
    if (!codeParam) {
      setAutoProduct(null)
      return
    }

    const clean = codeParam.trim().toLowerCase()
    const pool = [
      ...(categoryProducts || []),
      ...(activeProducts || []),
      ...(products || []),
    ]

    const match = pool.find((p) => {
      const pCode = (p.code || p.sku || '').toLowerCase()
      const pId = String(p.id || '').toLowerCase()
      const pSlug = (p.slug || '').toLowerCase()
      return pCode === clean || pId === clean || pSlug === clean || pId === `prod-${clean}`
    })

    if (match) {
      setAutoProduct(match)
    }
  }, [codeParam, categoryProducts, activeProducts])

  if (!cat) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 pt-28 text-center">
        <h1 className="mb-4 font-serif text-3xl text-paperstory-maroon">Category not found</h1>
        <Link to="/shop" className="gradient-btn rounded-full px-6 py-3 text-sm font-semibold text-white">
          Back to Shop
        </Link>
      </div>
    )
  }

  if (subcategory && !sub) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 pt-28 text-center">
        <h1 className="mb-4 font-serif text-3xl text-paperstory-maroon">Category not found</h1>
        <Link to={`/shop/${category}#shop-products`} className="gradient-btn rounded-full px-6 py-3 text-sm font-semibold text-white">
          Back to {cat.shortLabel}
        </Link>
      </div>
    )
  }

  if (type && !occasion) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 pt-28 text-center">
        <h1 className="mb-4 font-serif text-3xl text-paperstory-maroon">Category not found</h1>
        <Link
          to={`/shop/${category}/${subcategory}#shop-products`}
          className="gradient-btn rounded-full px-6 py-3 text-sm font-semibold text-white"
        >
          Back to {sub.label}
        </Link>
      </div>
    )
  }

  const title = occasion
    ? `${sub.label} — ${occasion.label}`
    : sub
      ? sub.label
      : cat.label

  const headerSubtitle = sub?.tagline || cat.description || null

  const breadcrumb = occasion
    ? `Home / Shop / ${cat.shortLabel} / ${sub.label} / ${occasion.label}`
    : sub
      ? `Home / Shop / ${cat.shortLabel} / ${sub.label}`
      : `Home / Shop / ${cat.shortLabel}`

  const gridTitle = occasion ? occasion.label : sub ? sub.label : cat.label
  const gridSubtitle = sub?.tagline || cat.description || null
  const basePath = shopPath(normalizedCategory, normalizedSub, type || null)
  const isHub = !sub && !occasion && isRegionalHubPath(basePath)
  const pagePath = isHub ? localizedPath(activeLocale, basePath) : basePath
  const seo = categorySeo(cat, sub, occasion, activeLocale?.country)
  const breadcrumbItems = [
    { name: 'Home', path: localizedPath(activeLocale, '/') },
    { name: 'Shop', path: localizedPath(activeLocale, '/shop') },
    { name: cat.shortLabel, path: localizedPath(activeLocale, `/shop/${normalizedCategory}`) },
  ]

  if (sub) {
    breadcrumbItems.push({
      name: sub.label,
      path: localizedPath(activeLocale, `/shop/${normalizedCategory}/${normalizedSub}`),
    })
  }

  if (occasion) {
    breadcrumbItems.push({
      name: occasion.label,
      path: pagePath,
    })
  }

  const structuredData = [
    buildBreadcrumbSchema(breadcrumbItems),
    buildCategoryFaqSchema(normalizedCategory, cat?.label || 'Wedding Stationery'),
    ...(categoryProducts.length
      ? [
          buildCollectionPageSchema({
            title: seo.title,
            description: seo.description,
            pagePath,
            products: categoryProducts,
            listName: title,
          }),
        ]
      : []),
  ]

  // Only emit cross-country hreflang alternates for main regional hubs in sitemap
  const isCategoryHub = isHub
  const isEmptyCategory = !isWebsiteInvitation && categoryProducts.length === 0

  return (
    <>
      <Seo
        title={seo.title}
        description={seo.description}
        path={pagePath}
        jsonLd={structuredData}
        noindex={isEmptyCategory}
        includeAlternates={isCategoryHub}
      />
      <PageHeader
        compact
        title={countryInfo ? `${title} — ${countryInfo.name}` : title}
        subtitle={headerSubtitle}
        subtitleItalic={Boolean(sub?.tagline)}
        breadcrumb={breadcrumb}
      />
      {countryInfo && <CountryBanner countryCode={activeLocale.country} />}
      <section className={`bg-paperstory-cream ${isWebsiteInvitation ? 'website-invite-section pb-2' : 'pb-8'}`}>
        <div className="mx-auto max-w-7xl space-y-4 px-4 pt-4 sm:px-6 lg:px-8">
          <CategoryFilterPills activeSlug={normalizedCategory} />
          <SubcategoryPills category={cat} activeSubSlug={normalizedSub} />
          {sub?.types?.length > 0 && (
            <TypePills category={cat} subcategory={sub} activeTypeSlug={type || null} />
          )}
        </div>

        {normalizedCategory === 'wedding-invitations' && (
          <WeddingPricingBanner countryCode={activeLocale?.country || detectedCountry} />
        )}

        {isWebsiteInvitation ? (
          <WebsiteInviteSlider
            image={sub.image}
            href={sub.externalUrl}
            title={sub.label}
            subtitle="Tap the invitation to open the live wedding website."
          />
        ) : (
          <ProductGrid
            compactTop
            showOnLoad
            title={gridTitle}
            subtitle={gridSubtitle}
            subtitleItalic={Boolean(sub?.tagline)}
            items={categoryProducts}
          />
        )}

        {/* Crawlable Category Guide & Internal Linking */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6 mt-10">
          <div className="rounded-2xl border border-paperstory-maroon/10 bg-white/80 p-5 sm:p-7 shadow-xs">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-paperstory-charcoal mb-2">
              {countryInfo ? `${title} Delivered to ${countryInfo.name}` : `About Our ${title}`}
            </h2>
            <p className="text-xs sm:text-sm text-paperstory-charcoal/80 leading-relaxed font-sans">
              Every piece in our <strong>{cat.label}</strong> collection is crafted to order in our Lahore studio using imported 350–600 GSM textured cardstocks, hot-foil stamping, hand-assembled wax seals, and bespoke English, Urdu, or Arabic calligraphy. Free digital design proofs are shared on WhatsApp before production begins{countryInfo ? `, with express door-to-door shipping to ${countryInfo.name} (${countryInfo.transitTime})` : ', with tracked worldwide DHL Express shipping to the UK, USA, UAE, Canada, Australia & across Pakistan'}.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <Link to={localizedPath(activeLocale, '/shop/wedding-invitations')} className="rounded-full bg-paperstory-wash px-3 py-1 font-medium text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition">Wedding Cards</Link>
              <Link to={localizedPath(activeLocale, '/shop/nikkahnama')} className="rounded-full bg-paperstory-wash px-3 py-1 font-medium text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition">Nikkahnama</Link>
              <Link to={localizedPath(activeLocale, '/shop/digital-invitations')} className="rounded-full bg-paperstory-wash px-3 py-1 font-medium text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition">Digital E-Invites</Link>
              <Link to="/shop/accessories-add-ons" className="rounded-full bg-paperstory-wash px-3 py-1 font-medium text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition">Wax Seals &amp; Ribbons</Link>
              <Link to={localizedPath(activeLocale, '/shop/favours')} className="rounded-full bg-paperstory-wash px-3 py-1 font-medium text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition">Wedding Favours</Link>
              <Link to={localizedPath(activeLocale, '/shipping')} className="rounded-full bg-paperstory-wash px-3 py-1 font-medium text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition">Worldwide Delivery Guide</Link>
            </div>
          </div>
        </div>

        <CategoryFaqSection
          categorySlug={normalizedCategory}
          categoryName={cat?.label || 'Wedding Stationery'}
        />

        <div className={`text-center ${isWebsiteInvitation ? 'pt-3 pb-2' : 'pt-6'}`}>
          <Link to={localizedPath(activeLocale, '/shop')} className="text-sm font-medium text-paperstory-maroon hover:underline">
            View all products
          </Link>
        </div>
      </section>

      {/* Auto-open direct design modal from WhatsApp / Direct Link */}
      {autoProduct && (
        <QuickViewModal
          product={autoProduct}
          onClose={() => {
            setAutoProduct(null)
            const p = new URLSearchParams(searchParams)
            p.delete('code')
            p.delete('item')
            p.delete('design')
            setSearchParams(p, { replace: true })
          }}
        />
      )}
    </>
  )
}

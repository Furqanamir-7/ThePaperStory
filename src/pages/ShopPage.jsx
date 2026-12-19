import { useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import CountryBanner from '../components/CountryBanner'
import CategoryFilterPills from '../components/CategoryFilterPills'
import CategoryCard from '../components/CategoryCard'
import ProductGrid from '../components/ProductGrid'
import Seo from '../components/Seo'
import { shopCategories } from '../data/products'
import { useStoreCatalog } from '../admin/AdminDataContext'
import { useInView } from '../hooks/useInView'
import { getCountrySeo, PAGE_SEO, buildBreadcrumbSchema, buildCollectionPageSchema } from '../utils/seo'
import { getLocaleFromPath, localizedPath } from '../config/locales'

export default function ShopPage() {
  const [ref, isVisible] = useInView()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const searchQuery = searchParams.get('search') || searchParams.get('q') || ''
  const { products: activeProducts } = useStoreCatalog()
  const activeLocale = getLocaleFromPath(location.pathname)
  const countryInfo = activeLocale?.country ? getCountrySeo(activeLocale.country) : null
  const pagePath = localizedPath(activeLocale, '/shop')

  const displayProducts = useMemo(() => {
    if (!searchQuery.trim()) return activeProducts
    const q = searchQuery.trim().toLowerCase()
    return activeProducts.filter((p) => {
      const name = (p.name || '').toLowerCase()
      const code = (p.code || p.sku || '').toLowerCase()
      const cat = (p.category || p.categorySlug || '').toLowerCase()
      return name.includes(q) || code.includes(q) || cat.includes(q)
    })
  }, [searchQuery, activeProducts])

  const seoTitle = searchQuery
    ? `Search: ${searchQuery} | The Paper Story`
    : countryInfo
      ? `Shop Custom Wedding Cards & Nikkahnama — ${countryInfo.name} | The Paper Story`
      : PAGE_SEO.shop.title
  const seoDesc = countryInfo
    ? `${PAGE_SEO.shop.description} ${countryInfo.transitTime}. Quotes in ${countryInfo.currency}.`
    : PAGE_SEO.shop.description

  const shopJsonLd = useMemo(() => {
    if (searchQuery) return []
    return [
      buildCollectionPageSchema({
        title: seoTitle,
        description: seoDesc,
        pagePath,
        products: displayProducts,
        listName: countryInfo ? `The Paper Story — ${countryInfo.name}` : 'All Stationery Collections',
      }),
      buildBreadcrumbSchema([
        { name: 'Home', path: localizedPath(activeLocale, '/') },
        { name: 'Shop', path: pagePath },
      ]),
    ]
  }, [searchQuery, seoTitle, seoDesc, pagePath, displayProducts, countryInfo, activeLocale])

  return (
    <>
      <Seo
        title={seoTitle}
        description={seoDesc}
        path={pagePath}
        jsonLd={shopJsonLd}
        noindex={Boolean(searchQuery)}
      />
      <PageHeader
        compact
        title={searchQuery ? `Search Results` : countryInfo ? `Shop — ${countryInfo.name}` : "Shop"}
        subtitle={
          searchQuery
            ? `Showing results for "${searchQuery}" (${displayProducts.length} items)`
            : countryInfo
              ? `Luxury bespoke stationery crafted in our studio & delivered across ${countryInfo.name}.`
              : "Luxury Stationery Designed for Every Celebration."
        }
        breadcrumb="Home / Shop"
      />
      {countryInfo && <CountryBanner countryCode={activeLocale.country} />}
      <section className="bg-paperstory-cream pb-12">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 pt-4">
          <CategoryFilterPills activeSlug={null} />
        </div>

        {/* Pocket of Beige Style Product Grid on /shop */}
        <ProductGrid
          compactTop
          showOnLoad
          title={searchQuery ? `Designs matching "${searchQuery}"` : "All Collections & Invitations"}
          subtitle={searchQuery ? undefined : "Explore our bespoke wedding invites, digital cards, stationery, and handcrafted gifting suites."}
          items={displayProducts}
        />

        {/* Categories Section */}
        <div ref={ref} className={`mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-paperstory-maroon/15 fade-in-up ${isVisible ? 'visible' : ''}`}>
          <h2 className="heading-brand mb-6 text-center text-2xl font-semibold sm:text-3xl">
            Browse by Category
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {shopCategories.map((cat) => (
              <CategoryCard key={cat.id} cat={cat} compact />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

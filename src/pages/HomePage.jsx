import { useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import Hero from '../components/Hero'
import CountryBanner from '../components/CountryBanner'
import ProductGrid from '../components/ProductGrid'
import InstagramShowcase from '../components/InstagramShowcase'
import PaperStoryDifference from '../components/PaperStoryDifference'
import OurStoryHome from '../components/OurStoryHome'
import WorldwideHome from '../components/WorldwideHome'
import RealWeddings from '../components/RealWeddings'
import Testimonials from '../components/Testimonials'
import FaqSection from '../components/FaqSection'
import Newsletter from '../components/Newsletter'
import Seo from '../components/Seo'
import { getBestSellers } from '../data/products'
import { useStoreCatalog } from '../admin/AdminDataContext'
import { buildOrganizationSchema, buildFaqSchema, getCountrySeo, PAGE_SEO } from '../utils/seo'
import { getLocaleFromPath, localizedPath } from '../config/locales'

export default function HomePage() {
  const location = useLocation()
  const { products: activeProducts } = useStoreCatalog()
  const bestSellers = useMemo(() => getBestSellers(activeProducts), [activeProducts])
  const activeLocale = getLocaleFromPath(location.pathname)
  const countryInfo = activeLocale?.country ? getCountrySeo(activeLocale.country) : null

  // Localized meta tags and canonical path for /en-us, /en-gb, /en-ae, /en-ca, /en-au, etc.
  const pageTitle = countryInfo ? countryInfo.title : PAGE_SEO.home.title
  const pageDescription = countryInfo ? countryInfo.description : PAGE_SEO.home.description
  const canonicalPath = activeLocale?.prefix ? activeLocale.prefix : '/'

  const jsonLdSchemas = [
    buildOrganizationSchema(),
    buildFaqSchema(activeLocale?.country),
  ]

  return (
    <>
      <Seo
        title={pageTitle}
        description={pageDescription}
        path={canonicalPath}
        jsonLd={jsonLdSchemas}
      />
      <Hero />

      {/* Regional shipping & currency banner when visiting a localized storefront */}
      {countryInfo && <CountryBanner countryCode={activeLocale.country} />}

      {/* Localized SEO Intro for Regional Markets (or semantic H1 for main root page) */}
      {!countryInfo ? (
        <h1 className="sr-only">
          The Paper Story — Custom Luxury Wedding Invitations, Urdu &amp; English Nikkahnama Certificates, Digital Video Invites &amp; Bespoke Stationery Shipped Worldwide
        </h1>
      ) : (
        <section className="bg-paperstory-cream pt-10 pb-4 border-b border-paperstory-maroon/10">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="heading-brand font-serif text-2xl sm:text-4xl font-semibold text-paperstory-charcoal">
              {countryInfo.heading}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-paperstory-ink/80 max-w-3xl mx-auto leading-relaxed font-sans">
              {countryInfo.subheading}
            </p>
            {countryInfo.cities && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {countryInfo.cities.map((city) => (
                  <span
                    key={city}
                    className="rounded-full bg-paperstory-wash border border-paperstory-maroon/15 px-3 py-1 text-xs font-medium text-paperstory-maroon"
                  >
                    📍 {city}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to={localizedPath(activeLocale, '/shop/nikkahnama')}
                className="rounded-full border border-paperstory-maroon/25 bg-white px-4 py-1.5 text-xs font-semibold text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition"
              >
                Nikkahnama Certificates
              </Link>
              <Link
                to={localizedPath(activeLocale, '/shop/wedding-invitations')}
                className="rounded-full border border-paperstory-maroon/25 bg-white px-4 py-1.5 text-xs font-semibold text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition"
              >
                Custom Wedding Cards
              </Link>
              <Link
                to={localizedPath(activeLocale, '/shop/digital-invitations')}
                className="rounded-full border border-paperstory-maroon/25 bg-white px-4 py-1.5 text-xs font-semibold text-paperstory-maroon hover:bg-paperstory-maroon hover:text-white transition"
              >
                Animated Video Invites
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 1. About the Paper Story */}
      <OurStoryHome />

      {/* 2. Worldwide */}
      <WorldwideHome />

      {/* 3. Real Moments */}
      <RealWeddings />

      {/* 4. The Paper Story Difference */}
      <PaperStoryDifference />

      {/* 5. Best Sellers */}
      <ProductGrid
        id="best-sellers"
        title="Best Sellers"
        subtitle=""
        items={bestSellers}
        isFeaturedCollection={true}
        showViewAll
      />

      {/* 6. Follow Us on Instagram */}
      <InstagramShowcase />

      {/* 7. Reviews */}
      <Testimonials />

      {/* 8. International & Custom Ordering FAQs (crawlable SEO content) */}
      <FaqSection countryCode={activeLocale?.country} />

      <Newsletter />
    </>
  )
}

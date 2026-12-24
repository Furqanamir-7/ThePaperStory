import { useLocation } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import CountryBanner from '../components/CountryBanner'
import Testimonials from '../components/Testimonials'
import Newsletter from '../components/Newsletter'
import Seo from '../components/Seo'
import { useInView } from '../hooks/useInView'
import { getCountrySeo, PAGE_SEO } from '../utils/seo'
import { getLocaleFromPath, localizedPath } from '../config/locales'

function AboutBody() {
  const [ref, isVisible] = useInView()

  return (
    <section className="bg-paperstory-cream py-16 sm:py-20">
      <div
        ref={ref}
        className={`mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 fade-in-up ${isVisible ? 'visible' : ''}`}
      >
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="overflow-hidden rounded-3xl">
            <img
              src="/IMG_E2315.JPG.jpeg"
              alt="Fatima and Huzaifa — The Paper Story"
              loading="lazy"
              className="aspect-[4/5] max-h-[70vh] w-full object-cover sm:max-h-none"
            />
          </div>

          <div>
            <div className="space-y-6 text-base leading-relaxed text-paperstory-ink/75 sm:text-[1.05rem]">
              <p>
                The Paper Story started before we got married, with a simple idea—to create stationery that
                people would genuinely love to keep.
              </p>
              <p>
                We&apos;re Fatima and Huzaifa, a husband-and-wife team behind the brand. Fatima, a
                traditional artist and self-taught graphic designer, designs every piece, while Huzaifa
                takes care of the printing and production to make sure each order is finished to the
                highest standard.
              </p>
              <p>
                We don&apos;t have a large team, and that&apos;s exactly how we like it. Every order is
                designed, printed, checked, and packed by us. It takes more time, but it means we know
                every piece that leaves our studio meets the quality we&apos;d be proud to put our name
                on.
              </p>
              <p>
                From wedding invitations to keepsakes and custom stationery, everything we create is made
                with care and attention to detail. Based in Pakistan, we work with couples and businesses
                worldwide—shipping custom wedding suites, Nikkah certificates, and bespoke packaging across
                the UK, USA, UAE, Canada, Australia, and worldwide. We&apos;re grateful to be part of your
                celebrations and hope our work becomes a cherished part of your story.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-paperstory-wash px-5 py-6 text-center">
                <p className="mb-1 text-xs font-semibold tracking-[0.18em] text-paperstory-maroon/65 uppercase">
                  Design
                </p>
                <h3 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon">Fatima</h3>
                <p className="text-sm leading-relaxed text-paperstory-ink/70">
                  Traditional artist &amp; self-taught graphic designer.
                </p>
              </div>
              <div className="rounded-2xl bg-paperstory-wash px-5 py-6 text-center">
                <p className="mb-1 text-xs font-semibold tracking-[0.18em] text-paperstory-maroon/65 uppercase">
                  Production
                </p>
                <h3 className="mb-2 font-serif text-xl font-semibold text-paperstory-maroon">Huzaifa</h3>
                <p className="text-sm leading-relaxed text-paperstory-ink/70">
                  Printing and production to the highest standard.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function AboutPage() {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const countryInfo = activeLocale?.country ? getCountrySeo(activeLocale.country) : null
  const canonicalPath = '/about'

  return (
    <>
      <Seo
        title={countryInfo ? `About The Paper Story — Delivering to ${countryInfo.name}` : PAGE_SEO.about.title}
        description={countryInfo ? `${PAGE_SEO.about.description} ${countryInfo.transitTime}.` : PAGE_SEO.about.description}
        path={canonicalPath}
        includeAlternates={false}
      />
      <PageHeader
        title="Our Story"
        subtitle="Stationery people would genuinely love to keep."
        breadcrumb="Home / About"
      />
      {countryInfo && <CountryBanner countryCode={activeLocale.country} />}
      <AboutBody />
      <Testimonials />
      <Newsletter />
    </>
  )
}

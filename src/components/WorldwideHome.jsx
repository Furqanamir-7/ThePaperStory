import { Link, useLocation } from 'react-router-dom'
import { useInView } from '../hooks/useInView'
import { STORE_WHATSAPP } from '../data/site'
import { getLocaleFromPath, getWeddingInviteStartingPrice, localizedPath } from '../config/locales'

const WHATSAPP_SHIPPING_URL = `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(
  'Hi! I would like to get a quote and delivery estimate for shipping custom invitations to my city.'
)}`

const REGIONS = [
  { flag: '🇬🇧', name: 'United Kingdom', time: '4–6 days', to: '/en-gb', countryCode: 'GB' },
  { flag: '🇺🇸', name: 'United States', time: '4–7 days', to: '/en-us', countryCode: 'US' },
  { flag: '🇪🇺', name: 'Europe', time: '4–7 days', to: '/en-eu', countryCode: 'EU' },
  { flag: '🇦🇪', name: 'UAE & Gulf', time: '3–5 days', to: '/en-ae', countryCode: 'AE' },
  { flag: '🇨🇦', name: 'Canada', time: '5–8 days', to: '/en-ca', countryCode: 'CA' },
  { flag: '🇦🇺', name: 'Australia', time: '5–8 days', to: '/en-au', countryCode: 'AU' },
  { flag: '🇵🇰', name: 'Pakistan', time: '2–4 days', to: '/en-pk', countryCode: 'PK' },
]

export default function WorldwideHome() {
  const [ref, isVisible] = useInView()
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)

  return (
    <section className="bg-paperstory-wash/60 py-12 sm:py-16 border-y border-paperstory-maroon/10">
      <div
        ref={ref}
        className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 fade-in-up ${isVisible ? 'visible' : ''}`}
      >
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paperstory-maroon/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-paperstory-maroon mb-3">
            <span>✈️</span>
            <span>Worldwide Delivery</span>
          </span>
          <h2 className="heading-brand font-serif text-2xl font-semibold sm:text-4xl text-paperstory-charcoal">
            We Ship Worldwide
          </h2>
          <p className="mt-2 text-sm sm:text-base text-paperstory-ink/75 leading-relaxed font-sans">
            Every piece is designed, printed, and packaged in our studio and delivered safely to couples and celebrations across the globe. Select your region for local currency estimates and delivery times.
          </p>
        </div>

        {/* Regional Quick Times Grid — real crawlable regional links */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4 mb-8">
          {REGIONS.map((r) => {
            const start = getWeddingInviteStartingPrice(r.countryCode)
            return (
              <Link
                key={r.name}
                to={r.to}
                className="rounded-2xl bg-white border border-paperstory-maroon/10 p-3.5 sm:p-4 text-center shadow-xs hover:border-paperstory-maroon/40 hover:-translate-y-0.5 hover:shadow-md transition"
                title={`Custom Wedding Invitations & Nikkahnama — ${r.name}`}
              >
                <div className="text-2xl mb-1.5">{r.flag}</div>
                <div className="font-serif font-semibold text-xs sm:text-sm text-paperstory-charcoal truncate">
                  {r.name}
                </div>
                <div className="text-[11px] font-medium text-paperstory-maroon mt-0.5">
                  {r.time}
                </div>
                {start && (
                  <div className="mt-1 text-[10px] font-semibold text-paperstory-charcoal/75">
                    From {start.converted} / Per Set
                  </div>
                )}
              </Link>
            )
          })}
        </div>

        {/* CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-center">
          <Link
            to={localizedPath(activeLocale, '/shipping')}
            className="inline-flex items-center gap-2 rounded-full bg-paperstory-maroon px-6 py-2.5 sm:px-8 sm:py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white shadow-sm hover:bg-paperstory-maroon-deep transition"
          >
            <span>View Full Shipping Guide</span>
            <span>→</span>
          </Link>
          <a
            href={WHATSAPP_SHIPPING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-paperstory-maroon/30 bg-white px-6 py-2.5 sm:px-8 sm:py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-paperstory-maroon hover:bg-paperstory-wash transition"
          >
            <span>Ask for Shipping Quote</span>
            <span>💬</span>
          </a>
        </div>
      </div>
    </section>
  )
}


import { Link, useLocation } from 'react-router-dom'
import { getCountrySeo } from '../utils/seo'
import { getLocaleFromPath, getWeddingInviteStartingPrice, localizedPath } from '../config/locales'

export default function CountryBanner({ countryCode }) {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const info = getCountrySeo(countryCode)
  if (!info) return null
  const starting = getWeddingInviteStartingPrice(countryCode)

  return (
    <div className="bg-paperstory-maroon text-white border-b border-paperstory-maroon-deep shadow-sm">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
          <div className="flex items-center gap-2.5">
            <span className="text-xl sm:text-2xl shrink-0" aria-hidden="true">{info.flag}</span>
            <div>
              <p className="text-xs sm:text-sm font-semibold tracking-wide">
                <span>Delivering to {info.name}</span>
                <span className="hidden sm:inline mx-2 text-white/50">•</span>
                <span className="text-paperstory-sand font-normal block sm:inline">
                  {info.transitTime}
                </span>
              </p>
              {info.cities && (
                <p className="text-[11px] text-white/80 hidden md:block">
                  Express door-to-door delivery to {info.cities.join(', ')} &amp; nationwide
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 shrink-0">
            {starting && (
              <Link
                to={localizedPath(activeLocale, '/shop/wedding-invitations')}
                className="text-[11px] font-semibold bg-white/15 px-2.5 py-0.5 rounded-full border border-white/25 hover:bg-white/25 transition"
              >
                Invites from {starting.compactLabel}
              </Link>
            )}
            <span className="text-[11px] font-mono font-semibold bg-white/15 px-2.5 py-0.5 rounded-full border border-white/20">
              Quotes in {info.currency} ({info.currencySymbol.trim()})
            </span>
            <Link
              to={localizedPath(activeLocale, '/shipping')}
              className="text-xs font-semibold text-white underline hover:text-paperstory-sand transition"
            >
              Shipping Guide →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}


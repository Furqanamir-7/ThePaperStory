import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { useRegionLocation } from '../context/LocationContext'
import { getCookieConsent, setCookieConsent } from '../utils/analytics'

export default function CookieBanner() {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const { detectedLocale, locationStatus, requestPreciseLocation } = useRegionLocation()
  const isAdminRoute = location.pathname.startsWith('/admin')
  const isHeadless = typeof navigator !== 'undefined' && Boolean(navigator.webdriver)

  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [geoNote, setGeoNote] = useState('')

  useEffect(() => {
    if (isAdminRoute || isHeadless) return
    const consent = getCookieConsent()
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 350)
      return () => clearTimeout(timer)
    }
  }, [isAdminRoute, isHeadless])

  useEffect(() => {
    const openPreferences = () => {
      setGeoNote('')
      setVisible(true)
    }
    window.addEventListener('tps-open-cookie-settings', openPreferences)
    return () => window.removeEventListener('tps-open-cookie-settings', openPreferences)
  }, [])

  if (isAdminRoute || isHeadless || !visible) return null

  const handleAllowLocationAndCookies = async () => {
    setBusy(true)
    setGeoNote('')
    setCookieConsent('accepted')
    const result = await requestPreciseLocation()
    setBusy(false)
    if (result?.method === 'geolocation') {
      setVisible(false)
    } else {
      setGeoNote(
        `Browser location wasn't granted — using ${detectedLocale?.label || 'your region'} via timezone. You can continue below or allow location in your browser settings.`
      )
    }
  }

  const chooseCookiesOnly = (choice) => {
    setCookieConsent(choice)
    setVisible(false)
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tps-location-cookie-title"
    >
      <aside
        aria-label="Cookie and location preferences"
        className="w-full max-w-md overflow-hidden rounded-t-3xl border border-paperstory-maroon/15 bg-[#FFFBF7] text-paperstory-ink shadow-2xl sm:rounded-3xl"
      >
        {/* Top luxury accent gradient */}
        <div className="h-1.5 w-full bg-gradient-to-r from-paperstory-maroon via-paperstory-berry to-paperstory-gold" />

        <div className="p-6 sm:p-7">
          {/* Header */}
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-paperstory-maroon/10 text-paperstory-maroon">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z" />
                <circle cx="12" cy="11" r="2.5" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold tracking-[0.2em] text-paperstory-maroon uppercase">
                Personalize Your Visit
              </span>
              <h2
                id="tps-location-cookie-title"
                className="mt-0.5 font-serif text-xl font-semibold text-paperstory-charcoal sm:text-2xl"
              >
                Allow Location &amp; Cookies
              </h2>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-paperstory-ink/75 sm:text-[13px]">
            Enable location &amp; cookie access so The Paper Story automatically shows accurate pricing and shipping timelines for your country.
          </p>

          {/* Benefits box */}
          <div className="mt-4 space-y-2 rounded-2xl border border-paperstory-maroon/10 bg-paperstory-wash/60 p-3.5 text-xs text-paperstory-charcoal/85">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 text-paperstory-maroon font-bold" aria-hidden="true">✓</span>
              <span>
                <strong>Local Currency Pricing:</strong> Shows Pakistan rates strictly in <strong>PKR</strong>, or converts automatically for UK, USA, Europe &amp; Australia.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <span className="mt-0.5 text-paperstory-maroon font-bold" aria-hidden="true">✓</span>
              <span>
                <strong>Region-Specific Delivery &amp; Cart:</strong> Remembers your cart items, preferences, and local courier timelines.
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-paperstory-maroon/10 pt-2 text-[11px]">
              <span className="text-paperstory-charcoal/65">Detected region:</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-paperstory-maroon border border-paperstory-maroon/15">
                📍 {detectedLocale?.label}
              </span>
            </div>
          </div>

          {geoNote && (
            <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
              {geoNote}
            </p>
          )}

          {/* Primary Location + Cookie Accept CTA */}
          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleAllowLocationAndCookies}
              className="gradient-btn flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-xs font-semibold tracking-wider text-white uppercase shadow-md transition hover:opacity-95 disabled:opacity-60 sm:text-sm cursor-pointer"
            >
              <span>
                {busy
                  ? 'Confirming Location…'
                  : locationStatus === 'granted'
                    ? 'Location & Cookies Active ✓'
                    : 'Allow Location & Cookies'}
              </span>
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => chooseCookiesOnly('accepted')}
                className="font-medium text-paperstory-maroon underline underline-offset-2 hover:opacity-80 cursor-pointer"
              >
                {geoNote ? `Continue with ${detectedLocale?.label}` : 'Allow Cookies Only'}
              </button>
              <div className="flex items-center gap-3 text-paperstory-ink/60">
                <button
                  type="button"
                  onClick={() => chooseCookiesOnly('essential')}
                  className="hover:text-paperstory-maroon underline underline-offset-2 cursor-pointer"
                >
                  Essential Only
                </button>
                <Link
                  to={localizedPath(activeLocale, '/privacy-policy')}
                  onClick={() => setVisible(false)}
                  className="hover:text-paperstory-maroon underline underline-offset-2"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  )
}

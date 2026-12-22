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

  useEffect(() => {
    if (isAdminRoute || isHeadless) return
    if (!getCookieConsent()) {
      const timer = setTimeout(() => setVisible(true), 500)
      return () => clearTimeout(timer)
    }
  }, [isAdminRoute, isHeadless])

  useEffect(() => {
    const openPreferences = () => setVisible(true)
    window.addEventListener('tps-open-cookie-settings', openPreferences)
    return () => window.removeEventListener('tps-open-cookie-settings', openPreferences)
  }, [])

  if (isAdminRoute || isHeadless || !visible) return null

  const handleAllowLocationAndCookies = async () => {
    setBusy(true)
    setCookieConsent('accepted')
    await requestPreciseLocation()
    setBusy(false)
    setVisible(false)
  }

  const chooseCookiesOnly = (choice) => {
    setCookieConsent(choice)
    setVisible(false)
  }

  return (
    <aside
      aria-label="Cookie and location preferences"
      className="fixed bottom-4 left-4 right-16 z-40 rounded-2xl border border-paperstory-maroon/15 bg-white/95 p-4 text-xs text-paperstory-ink shadow-lg backdrop-blur-md sm:right-auto sm:max-w-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-serif text-sm font-semibold text-paperstory-maroon">
          Location &amp; Cookie Access
        </p>
        <span className="rounded-full bg-paperstory-wash px-2 py-0.5 text-[10px] font-semibold text-paperstory-maroon">
          {detectedLocale?.label}
        </span>
      </div>
      <p className="mt-1.5 leading-relaxed text-paperstory-ink/75">
        Allow location &amp; cookies so we automatically display wedding invitation pricing and delivery timelines in your local currency.{' '}
        <Link
          to={localizedPath(activeLocale, '/privacy-policy')}
          className="font-medium text-paperstory-maroon underline underline-offset-2"
        >
          Privacy Policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={handleAllowLocationAndCookies}
          className="rounded-full bg-paperstory-maroon px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-paperstory-maroon-deep disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Detecting…' : locationStatus === 'granted' ? 'Location Enabled ✓' : 'Allow Location & Cookies'}
        </button>
        <button
          type="button"
          onClick={() => chooseCookiesOnly('accepted')}
          className="rounded-full border border-paperstory-maroon/25 bg-paperstory-cream px-3 py-1.5 text-[11px] font-semibold text-paperstory-maroon transition hover:bg-paperstory-wash cursor-pointer"
        >
          Cookies Only
        </button>
        <button
          type="button"
          onClick={() => chooseCookiesOnly('essential')}
          className="px-2 py-1.5 text-[11px] font-medium text-paperstory-ink/60 hover:text-paperstory-maroon cursor-pointer"
        >
          Essential Only
        </button>
      </div>
    </aside>
  )
}

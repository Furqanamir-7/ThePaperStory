import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getLocaleFromPath, localizedPath } from '../config/locales'
import { getCookieConsent, setCookieConsent } from '../utils/analytics'

export default function CookieBanner() {
  const location = useLocation()
  const activeLocale = getLocaleFromPath(location.pathname)
  const isAdminRoute = location.pathname.startsWith('/admin')
  const isHeadless = typeof navigator !== 'undefined' && Boolean(navigator.webdriver)

  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (isAdminRoute || isHeadless) return
    if (!getCookieConsent()) {
      const timer = setTimeout(() => setVisible(true), 600)
      return () => clearTimeout(timer)
    }
  }, [isAdminRoute, isHeadless])

  useEffect(() => {
    const openPreferences = () => setVisible(true)
    window.addEventListener('tps-open-cookie-settings', openPreferences)
    return () => window.removeEventListener('tps-open-cookie-settings', openPreferences)
  }, [])

  if (isAdminRoute || isHeadless || !visible) return null

  const choose = (choice) => {
    setCookieConsent(choice)
    setVisible(false)
  }

  return (
    <aside
      aria-label="Cookie and privacy notice"
      className="fixed bottom-4 left-4 right-16 z-40 rounded-2xl border border-paperstory-maroon/15 bg-white/95 p-4 text-xs text-paperstory-ink shadow-lg backdrop-blur-md sm:right-auto sm:max-w-sm"
    >
      <p className="font-serif text-sm font-semibold text-paperstory-maroon">
        Cookies &amp; Privacy
      </p>
      <p className="mt-1 leading-relaxed text-paperstory-ink/75">
        We use essential storage for your cart and optional analytics to improve your browsing experience.{' '}
        <Link
          to={localizedPath(activeLocale, '/privacy-policy')}
          className="font-medium text-paperstory-maroon underline underline-offset-2"
        >
          Privacy Policy
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => choose('accepted')}
          className="rounded-full bg-paperstory-maroon px-4 py-1.5 text-[11px] font-semibold text-white transition hover:bg-paperstory-maroon-deep cursor-pointer"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => choose('essential')}
          className="rounded-full border border-paperstory-maroon/25 bg-paperstory-cream px-3.5 py-1.5 text-[11px] font-semibold text-paperstory-maroon transition hover:bg-paperstory-wash cursor-pointer"
        >
          Essential Only
        </button>
      </div>
    </aside>
  )
}

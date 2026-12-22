import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useStoreCatalog } from '../admin/AdminDataContext'
import { getCookieConsent } from '../utils/analytics'

const VALID_GA_RE = /^(G|GT|AW|UA)-[A-Z0-9-]+$/i
const VALID_PIXEL_RE = /^\d{6,20}$/

export default function AnalyticsManager() {
  const { settings = {} } = useStoreCatalog()
  const location = useLocation()
  const [consent, setConsent] = useState(() => getCookieConsent())
  const gaInitRef = useRef('')
  const pixelInitRef = useRef('')
  const lastTrackedPathRef = useRef('')

  const isAdminRoute = location.pathname.startsWith('/admin')
  const isHeadless = typeof navigator !== 'undefined' && Boolean(navigator.webdriver)

  const gaId = String(settings.googleAnalyticsId || import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim()
  const metaPixelId = String(settings.metaPixelId || '').trim()
  const validGaId = VALID_GA_RE.test(gaId) ? gaId : ''
  const validPixelId = VALID_PIXEL_RE.test(metaPixelId) ? metaPixelId : ''

  useEffect(() => {
    const onConsent = (e) => {
      setConsent(e?.detail || getCookieConsent())
    }
    window.addEventListener('tps-consent-updated', onConsent)
    return () => window.removeEventListener('tps-consent-updated', onConsent)
  }, [])

  // Initialize & configure Google Analytics (GA4)
  useEffect(() => {
    if (isAdminRoute || isHeadless || !validGaId) return

    window.dataLayer = window.dataLayer || []
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments)
      }
      window.gtag('consent', 'default', {
        analytics_storage: consent === 'essential' ? 'denied' : 'granted',
        ad_storage: consent === 'accepted' ? 'granted' : 'denied',
        ad_user_data: consent === 'accepted' ? 'granted' : 'denied',
        ad_personalization: consent === 'accepted' ? 'granted' : 'denied',
      })
      window.gtag('js', new Date())
    }

    if (!document.querySelector(`script[data-tps-ga="${validGaId}"]`)) {
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validGaId)}`
      script.setAttribute('data-tps-ga', validGaId)
      document.head.appendChild(script)
    }

    if (gaInitRef.current !== validGaId) {
      window.gtag('config', validGaId, { send_page_view: false })
      gaInitRef.current = validGaId
    }
  }, [isAdminRoute, isHeadless, validGaId, consent])

  // Update Google Consent Mode whenever user changes cookie choice
  useEffect(() => {
    if (isAdminRoute || isHeadless || typeof window.gtag !== 'function') return
    if (!consent) return
    window.gtag('consent', 'update', {
      analytics_storage: consent === 'essential' ? 'denied' : 'granted',
      ad_storage: consent === 'accepted' ? 'granted' : 'denied',
      ad_user_data: consent === 'accepted' ? 'granted' : 'denied',
      ad_personalization: consent === 'accepted' ? 'granted' : 'denied',
    })
  }, [consent, isAdminRoute, isHeadless])

  // Initialize Meta Pixel when configured & not opted out
  useEffect(() => {
    if (isAdminRoute || isHeadless || !validPixelId || consent === 'essential') return

    if (typeof window.fbq !== 'function') {
      ;(function (f, b, e, v, n, t, s) {
        if (f.fbq) return
        n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
        }
        if (!f._fbq) f._fbq = n
        n.push = n
        n.loaded = true
        n.version = '2.0'
        n.queue = []
        t = b.createElement(e)
        t.async = true
        t.src = v
        s = b.getElementsByTagName(e)[0]
        s?.parentNode?.insertBefore(t, s)
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js')
    }

    if (pixelInitRef.current !== validPixelId) {
      window.fbq('init', validPixelId)
      pixelInitRef.current = validPixelId
    }
  }, [isAdminRoute, isHeadless, validPixelId, consent])

  // Track SPA route page views across GA4 and Meta Pixel
  useEffect(() => {
    if (isAdminRoute || isHeadless) return
    const fullPath = `${location.pathname}${location.search}`
    if (lastTrackedPathRef.current === fullPath) return
    lastTrackedPathRef.current = fullPath

    if (validGaId && typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', {
        page_path: fullPath,
        page_location: window.location.href,
        page_title: document.title,
      })
    }

    if (validPixelId && consent !== 'essential' && typeof window.fbq === 'function') {
      window.fbq('track', 'PageView')
    }
  }, [location.pathname, location.search, isAdminRoute, isHeadless, validGaId, validPixelId, consent])

  return null
}

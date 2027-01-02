import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { getCookieConsent } from '../utils/analytics'
import {
  CF_COUNTRY_COOKIE_NAME,
  COUNTRY_COOKIE_NAME,
  LOCATION_GRANTED_KEY,
  MANUAL_COUNTRY_KEY,
  countryFromCoordinates,
  deleteCookieValue,
  detectCountryFromEnvironment,
  getCookieValue,
  isValidSupportedCountry,
  localeForCountryCode,
  mapIsoToSupportedCountry,
  setCookieValue,
} from '../utils/location'

const LocationContext = createContext(null)

function readInitialCountry() {
  // 1. Trust Cloudflare edge IP geolocation cookie (works in WebViews & VPNs across all regions)
  const cfCode = mapIsoToSupportedCountry(getCookieValue(CF_COUNTRY_COOKIE_NAME))
  if (cfCode) return cfCode

  // 2. Previously saved auto cookie/storage if edge cookie wasn't attached
  const consent = getCookieConsent()
  if (consent !== 'essential') {
    const cookieCode = getCookieValue(COUNTRY_COOKIE_NAME)
    if (isValidSupportedCountry(cookieCode)) return cookieCode.toUpperCase()
    try {
      const stored = localStorage.getItem('tps_detected_country')
      if (isValidSupportedCountry(stored)) return stored.toUpperCase()
    } catch (e) {}
  }

  // 3. Timezone / language fallback (defaults safely to US/USD)
  return detectCountryFromEnvironment()
}

export function LocationProvider({ children }) {
  const [detectedCountry, setDetectedCountry] = useState(() => readInitialCountry())
  const [locationStatus, setLocationStatus] = useState(() => {
    try {
      return localStorage.getItem(LOCATION_GRANTED_KEY) === 'true' ? 'granted' : 'auto'
    } catch (e) {
      return 'auto'
    }
  })

  const persistCountry = useCallback((code, explicitLocation = false) => {
    if (!isValidSupportedCountry(code)) return
    const upper = code.toUpperCase()
    setDetectedCountry(upper)

    if (getCookieConsent() !== 'essential') {
      setCookieValue(COUNTRY_COOKIE_NAME, upper, 30)
      try {
        localStorage.setItem('tps_detected_country', upper)
        if (explicitLocation) localStorage.setItem(LOCATION_GRANTED_KEY, 'true')
      } catch (e) {}
    }
  }, [])

  // Clear any legacy manual region override and always sync with Cloudflare edge /api/geo
  useEffect(() => {
    try {
      localStorage.removeItem(MANUAL_COUNTRY_KEY)
    } catch (e) {}
    let cancelled = false
    fetch('/api/geo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.country) return
        const mapped = mapIsoToSupportedCountry(data.country)
        if (mapped) {
          persistCountry(mapped, false)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [persistCountry])

  // Sync country cookie whenever cookie consent changes
  useEffect(() => {
    const handleConsentChange = (e) => {
      const choice = e?.detail || getCookieConsent()
      if (choice === 'essential') {
        deleteCookieValue(COUNTRY_COOKIE_NAME)
        try {
          localStorage.removeItem('tps_detected_country')
          localStorage.removeItem(LOCATION_GRANTED_KEY)
        } catch (err) {}
      } else if (choice === 'accepted') {
        setCookieValue(COUNTRY_COOKIE_NAME, detectedCountry, 30)
        try {
          localStorage.setItem('tps_detected_country', detectedCountry)
        } catch (err) {}
      }
    }
    window.addEventListener('tps-consent-updated', handleConsentChange)
    return () => window.removeEventListener('tps-consent-updated', handleConsentChange)
  }, [detectedCountry])

  const requestPreciseLocation = useCallback(() => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const fallback = detectCountryFromEnvironment()
        persistCountry(fallback, false)
        setLocationStatus('unsupported')
        resolve({ country: fallback, method: 'timezone' })
        return
      }

      setLocationStatus('requesting')
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const fromCoords = countryFromCoordinates(pos.coords.latitude, pos.coords.longitude)
          const resolved = fromCoords || detectCountryFromEnvironment()
          persistCountry(resolved, true)
          setLocationStatus('granted')
          resolve({ country: resolved, method: fromCoords ? 'geolocation' : 'timezone' })
        },
        () => {
          const fallback = detectCountryFromEnvironment()
          persistCountry(fallback, false)
          setLocationStatus('denied')
          resolve({ country: fallback, method: 'timezone' })
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 3600000 }
      )
    })
  }, [persistCountry])

  const detectedLocale = localeForCountryCode(detectedCountry)

  return (
    <LocationContext.Provider
      value={{
        detectedCountry,
        detectedLocale,
        locationStatus,
        requestPreciseLocation,
        setDetectedCountry: persistCountry,
      }}
    >
      {children}
    </LocationContext.Provider>
  )
}

export function useRegionLocation() {
  const ctx = useContext(LocationContext)
  if (!ctx) {
    const fallback = detectCountryFromEnvironment()
    return {
      detectedCountry: fallback,
      detectedLocale: localeForCountryCode(fallback),
      locationStatus: 'auto',
      requestPreciseLocation: async () => ({ country: fallback, method: 'timezone' }),
      setDetectedCountry: () => {},
    }
  }
  return ctx
}

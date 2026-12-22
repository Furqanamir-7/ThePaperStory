import { getLocale } from '../config/locales'

export const COUNTRY_COOKIE_NAME = 'tps_country'
export const LOCATION_GRANTED_KEY = 'tps_location_granted'

const SUPPORTED_COUNTRIES = new Set(['PK', 'GB', 'US', 'AU', 'EU', 'AE', 'CA'])

export function getCookieValue(name) {
  if (typeof document === 'undefined') return null
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

export function setCookieValue(name, value, days = 30) {
  if (typeof document === 'undefined') return
  const maxAge = Math.max(0, Math.round(days * 86400))
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`
}

export function deleteCookieValue(name) {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=; max-age=0; path=/; SameSite=Lax`
}

export function isValidSupportedCountry(code) {
  return Boolean(code && SUPPORTED_COUNTRIES.has(String(code).toUpperCase()))
}

/** Map browser latitude/longitude to region without third-party network latency. */
export function countryFromCoordinates(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null

  // Pakistan: lat 23.5..37.2, lng 60.8..77.9
  if (lat >= 23.5 && lat <= 37.2 && lng >= 60.8 && lng <= 77.9) return 'PK'

  // UAE & immediate Gulf: lat 22.4..26.5, lng 51.5..56.5
  if (lat >= 22.4 && lat <= 26.5 && lng >= 51.5 && lng <= 56.5) return 'AE'

  // United Kingdom & Ireland: lat 49.8..60.9, lng -8.6..1.8
  if (lat >= 49.8 && lat <= 60.9 && lng >= -8.6 && lng <= 1.8) return 'GB'

  // Continental Europe: lat 35.0..71.2, lng -10.0..32.0
  if (lat >= 35.0 && lat <= 71.2 && lng >= -10.0 && lng <= 32.0) return 'EU'

  // Australia: lat -44.0..-10.0, lng 112.0..154.0
  if (lat >= -44.0 && lat <= -10.0 && lng >= 112.0 && lng <= 154.0) return 'AU'

  // Canada (north of main US line, simplified)
  if (lat >= 42.0 && lat <= 83.2 && lng >= -141.0 && lng <= -52.0 && lat >= 49.0) return 'CA'

  // United States (continental + Alaska + Hawaii)
  if (
    (lat >= 24.4 && lat <= 49.5 && lng >= -125.0 && lng <= -66.9) ||
    (lat >= 51.2 && lat <= 71.4 && lng >= -170.0 && lng <= -129.9) ||
    (lat >= 18.9 && lat <= 22.3 && lng >= -160.3 && lng <= -154.8)
  ) {
    return 'US'
  }

  return null
}

/** Instant 0ms fallback country detection via timezone & navigator language. */
export function detectCountryFromEnvironment() {
  if (typeof window === 'undefined') return 'PK'

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    if (tz === 'Asia/Karachi') return 'PK'
    if (tz === 'Europe/London' || tz === 'Europe/Belfast') return 'GB'
    if (tz === 'Asia/Dubai' || tz === 'Asia/Abu_Dhabi' || tz === 'Asia/Muscat' || tz === 'Asia/Qatar' || tz === 'Asia/Riyadh') {
      return 'AE'
    }
    if (tz.startsWith('Australia/')) return 'AU'
    if (tz.startsWith('Europe/')) return 'EU'
    if (
      tz.startsWith('America/Toronto') ||
      tz.startsWith('America/Vancouver') ||
      tz.startsWith('America/Edmonton') ||
      tz.startsWith('America/Winnipeg') ||
      tz.startsWith('America/Halifax')
    ) {
      return 'CA'
    }
    if (tz.startsWith('America/') || tz.startsWith('Pacific/Honolulu')) return 'US'
  } catch (e) {}

  try {
    const lang = (navigator.language || '').toUpperCase()
    const parts = lang.split('-')
    const region = parts[1]
    if (region && SUPPORTED_COUNTRIES.has(region)) return region
  } catch (e) {}

  return 'PK'
}

export function localeForCountryCode(code) {
  return getLocale(code || 'PK')
}

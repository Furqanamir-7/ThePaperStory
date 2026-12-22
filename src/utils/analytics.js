export const COOKIE_CONSENT_KEY = 'tps_cookie_consent'

export function getCookieConsent() {
  try {
    return localStorage.getItem(COOKIE_CONSENT_KEY)
  } catch (e) {
    return null
  }
}

export function setCookieConsent(value) {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, value)
  } catch (e) {}
  window.dispatchEvent(new CustomEvent('tps-consent-updated', { detail: value }))
}

export function trackStoreEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params)
  }
  if (typeof window.fbq === 'function') {
    if (eventName === 'purchase') {
      window.fbq('track', 'Purchase', params)
    } else if (eventName === 'generate_lead' || eventName === 'newsletter_signup') {
      window.fbq('track', 'Lead', params)
    }
  }
}

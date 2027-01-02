export const SITE_URL = 'https://www.thepaperstory.store'

/** Base routes that genuinely serve distinct country-localized hubs and appear in sitemap.xml with hreflang */
export const REGIONAL_HUB_BASE_PATHS = new Set([
  '/',
  '/shop',
  '/shipping',
  '/shop/wedding-invitations',
  '/shop/digital-invitations',
  '/shop/nikkahnama',
  '/shop/favours',
  '/shop/gifting-envelopes-tags',
  '/shop/ramadan-eid-gifts',
])

export const LOCALES = [
  {
    code: 'en',
    prefix: '',
    hreflang: 'en',
    htmlLang: 'en',
    country: null,
    currency: 'USD',
    currencySymbol: '$',
    label: 'International (USD)',
  },
  {
    code: 'en-pk',
    prefix: '/en-pk',
    hreflang: 'en-PK',
    htmlLang: 'en-PK',
    country: 'PK',
    currency: 'PKR',
    currencySymbol: 'Rs. ',
    label: 'Pakistan (PKR)',
  },
  {
    code: 'en-us',
    prefix: '/en-us',
    hreflang: 'en-US',
    htmlLang: 'en-US',
    country: 'US',
    currency: 'USD',
    currencySymbol: '$',
    label: 'United States (USD)',
  },
  {
    code: 'en-gb',
    prefix: '/en-gb',
    hreflang: 'en-GB',
    htmlLang: 'en-GB',
    country: 'GB',
    currency: 'GBP',
    currencySymbol: '£',
    label: 'United Kingdom (GBP)',
  },
  {
    code: 'en-ae',
    prefix: '/en-ae',
    hreflang: 'en-AE',
    htmlLang: 'en-AE',
    country: 'AE',
    currency: 'AED',
    currencySymbol: 'AED ',
    label: 'UAE (AED)',
  },
  {
    code: 'en-ca',
    prefix: '/en-ca',
    hreflang: 'en-CA',
    htmlLang: 'en-CA',
    country: 'CA',
    currency: 'CAD',
    currencySymbol: 'CA$',
    label: 'Canada (CAD)',
  },
  {
    code: 'en-au',
    prefix: '/en-au',
    hreflang: 'en-AU',
    htmlLang: 'en-AU',
    country: 'AU',
    currency: 'AUD',
    currencySymbol: 'A$',
    label: 'Australia (AUD)',
  },
  {
    code: 'en-eu',
    prefix: '/en-eu',
    hreflang: null,
    htmlLang: 'en',
    country: 'EU',
    currency: 'EUR',
    currencySymbol: '€',
    label: 'Europe (EUR)',
  },
]

export const DEFAULT_LOCALE = LOCALES[0]
export const LOCALE_CODES = LOCALES.map((l) => l.code)

export const COUNTRY_ALIASES = {
  us: 'en-us',
  usa: 'en-us',
  uk: 'en-gb',
  gb: 'en-gb',
  pk: 'en-pk',
  pak: 'en-pk',
  ae: 'en-ae',
  uae: 'en-ae',
  ca: 'en-ca',
  can: 'en-ca',
  au: 'en-au',
  aus: 'en-au',
  eu: 'en-eu',
  europe: 'en-eu',
}

export function getLocale(code) {
  if (!code) return DEFAULT_LOCALE
  const clean = String(code).toLowerCase().replace(/^\//, '')
  const resolvedCode = COUNTRY_ALIASES[clean] || clean
  return (
    LOCALES.find(
      (l) =>
        l.code === resolvedCode ||
        l.prefix === `/${resolvedCode}` ||
        (l.country && l.country.toLowerCase() === clean)
    ) || DEFAULT_LOCALE
  )
}

/** Check if a path segment is a country or locale identifier */
export function isCountryOrLocaleRoute(segment) {
  if (!segment) return false
  const clean = String(segment).toLowerCase().replace(/^\//, '')
  return Boolean(
    COUNTRY_ALIASES[clean] ||
    LOCALES.some((l) => l.code === clean || l.prefix === `/${clean}` || (l.country && l.country.toLowerCase() === clean))
  )
}

/** Extract active locale from current browser pathname */
export function getLocaleFromPath(pathname = '/') {
  const segments = String(pathname).split('/').filter(Boolean)
  if (segments.length > 0 && isCountryOrLocaleRoute(segments[0])) {
    return getLocale(segments[0])
  }
  return DEFAULT_LOCALE
}

/** Strip any leading locale/country prefix (e.g. "/en-gb/shop" -> "/shop", "/us" -> "/"). */
export function stripLocalePrefix(path = '/') {
  const raw = String(path || '/').split('?')[0].split('#')[0]
  const segments = raw.split('/').filter(Boolean)
  if (segments.length > 0 && isCountryOrLocaleRoute(segments[0])) {
    const rest = segments.slice(1).join('/')
    return rest ? `/${rest}` : '/'
  }
  return raw.startsWith('/') ? raw : `/${raw}`
}

/** Relative localized path preserving target locale prefix without ever double-prefixing. */
export function localizedPath(locale, path = '/') {
  const basePath = stripLocalePrefix(path)
  const clean = basePath === '/' ? '' : basePath
  const prefix = locale?.prefix || ''
  return `${prefix}${clean}` || '/'
}

/** Absolute URL of `path` in a given locale. Strips any existing locale prefix first. */
export function localeUrl(locale, path = '/') {
  const basePath = stripLocalePrefix(path)
  const prefix = locale?.prefix || ''
  if (basePath === '/') {
    return prefix ? `${SITE_URL}${prefix}` : `${SITE_URL}/`
  }
  return `${SITE_URL}${prefix}${basePath}`
}

/** Check if a path belongs to the localized international hub set. */
export function isRegionalHubPath(path = '/') {
  return REGIONAL_HUB_BASE_PATHS.has(stripLocalePrefix(path))
}

const EU_HREFLANG_CODES = ['IE', 'DE', 'FR', 'NL', 'BE', 'AT', 'IT', 'ES']

/** hreflang map for one page: every locale with a valid ISO hreflang (including EU countries -> /en-eu) plus x-default. */
export function alternatesFor(path = '/') {
  const basePath = stripLocalePrefix(path)
  const map = {}
  for (const l of LOCALES) {
    if (l.hreflang) {
      map[l.hreflang] = localeUrl(l, basePath)
    } else if (l.code === 'en-eu') {
      const euHref = localeUrl(l, basePath)
      for (const cc of EU_HREFLANG_CODES) {
        map[`en-${cc}`] = euHref
      }
    }
  }
  map['x-default'] = localeUrl(DEFAULT_LOCALE, basePath)
  return map
}

export function ogLocaleFor(locale) {
  const map = {
    'en': 'en_US',
    'en-pk': 'en_PK',
    'en-us': 'en_US',
    'en-gb': 'en_GB',
    'en-ae': 'en_AE',
    'en-ca': 'en_CA',
    'en-au': 'en_AU',
    'en-eu': 'en_IE',
  }
  return map[locale?.code] || 'en_US'
}

// Exchange rates relative to PKR
export const CURRENCY_RATES = {
  PKR: 1,
  USD: 1 / 280,
  EUR: 1 / 300,
  GBP: 1 / 360,
  AED: 1 / 76,
  CAD: 1 / 205,
  AUD: 1 / 185,
}

export function formatPriceCurrency(pkrAmount, currencyCode = 'USD') {
  if (!pkrAmount || isNaN(pkrAmount)) return null
  const num = Number(pkrAmount)
  const target = currencyCode.toUpperCase()

  if (target === 'PKR') {
    return `PKR ${num.toLocaleString('en-PK')}`
  }

  const rate = CURRENCY_RATES[target] || CURRENCY_RATES.USD
  const converted = Math.max(1, Math.round(num * rate))
  const loc = LOCALES.find((l) => l.currency === target) || DEFAULT_LOCALE
  return `${loc.currencySymbol}${converted.toLocaleString()} ${target}`
}

/** Format a stored product price string (e.g. "PKR 1000") into the active locale's currency. */
export function formatDisplayPrice(priceValue, locale) {
  if (!priceValue) return null
  const raw = String(priceValue).trim()
  if (!locale || !locale.country || locale.currency === 'PKR') return raw
  const match = raw.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/)
  if (!match) return raw
  const pkr = Number(match[1])
  if (!pkr || Number.isNaN(pkr)) return raw
  const converted = formatPriceCurrency(pkr, locale.currency)
  return converted ? `${converted} (${raw})` : raw
}

export const WEDDING_INVITE_STARTING_PRICES = [
  {
    countryCode: 'PK',
    localeCode: 'en-pk',
    prefix: '/en-pk',
    name: 'Pakistan',
    shortName: 'Pakistan',
    flag: '🇵🇰',
    pkr: 310,
    currency: 'PKR',
  },
  {
    countryCode: 'EU',
    localeCode: 'en-eu',
    prefix: '/en-eu',
    name: 'Europe',
    shortName: 'Europe',
    flag: '🇪🇺',
    pkr: 550,
    currency: 'EUR',
  },
  {
    countryCode: 'GB',
    localeCode: 'en-gb',
    prefix: '/en-gb',
    name: 'United Kingdom',
    shortName: 'UK',
    flag: '🇬🇧',
    pkr: 610,
    currency: 'GBP',
  },
  {
    countryCode: 'US',
    localeCode: 'en-us',
    prefix: '/en-us',
    name: 'United States',
    shortName: 'USA',
    flag: '🇺🇸',
    pkr: 610,
    currency: 'USD',
  },
  {
    countryCode: 'AU',
    localeCode: 'en-au',
    prefix: '/en-au',
    name: 'Australia',
    shortName: 'Australia',
    flag: '🇦🇺',
    pkr: 610,
    currency: 'AUD',
  },
  {
    countryCode: 'CA',
    localeCode: 'en-ca',
    prefix: '/en-ca',
    name: 'Canada',
    shortName: 'Canada',
    flag: '🇨🇦',
    pkr: 610,
    currency: 'CAD',
  },
  {
    countryCode: 'AE',
    localeCode: 'en-ae',
    prefix: '/en-ae',
    name: 'UAE',
    shortName: 'UAE',
    flag: '🇦🇪',
    pkr: 610,
    currency: 'AED',
  },
]

export function formatStartingCardCurrency(pkrAmount, currencyCode = 'PKR') {
  const num = Number(pkrAmount)
  if (!num || Number.isNaN(num)) return null
  const target = String(currencyCode || 'PKR').toUpperCase()
  if (target === 'PKR') return `PKR ${num.toLocaleString('en-PK')}`
  const rate = CURRENCY_RATES[target] || CURRENCY_RATES.USD
  const converted = num * rate
  const loc = LOCALES.find((l) => l.currency === target) || DEFAULT_LOCALE
  const formatted = converted < 20 ? converted.toFixed(2) : Math.round(converted).toLocaleString()
  return `${loc.currencySymbol}${formatted} ${target}`
}

export function getWeddingInviteStartingPrice(countryCode) {
  if (!countryCode) return null
  const upper = String(countryCode).toUpperCase().trim()
  const alias = upper === 'UK' ? 'GB' : upper === 'USA' ? 'US' : upper === 'UAE' ? 'AE' : upper
  const entry =
    WEDDING_INVITE_STARTING_PRICES.find((p) => p.countryCode === alias) ||
    WEDDING_INVITE_STARTING_PRICES.find((p) => p.countryCode === 'US')
  if (!entry) return null
  const converted = formatStartingCardCurrency(entry.pkr, entry.currency)
  const pkrLabel = `PKR ${entry.pkr.toLocaleString('en-PK')}`
  return {
    ...entry,
    converted,
    pkrLabel,
    compactLabel: entry.currency === 'PKR' ? `${pkrLabel} / Per Set` : `${converted} / Per Set`,
  }
}

const REGION_CURRENCY_META = [
  { countryCode: 'PK', prefix: '/en-pk', name: 'Pakistan', shortName: 'Pakistan', flag: '🇵🇰', currency: 'PKR' },
  { countryCode: 'GB', prefix: '/en-gb', name: 'United Kingdom', shortName: 'UK', flag: '🇬🇧', currency: 'GBP' },
  { countryCode: 'US', prefix: '/en-us', name: 'United States', shortName: 'USA', flag: '🇺🇸', currency: 'USD' },
  { countryCode: 'EU', prefix: '/en-eu', name: 'Europe', shortName: 'Europe', flag: '🇪🇺', currency: 'EUR' },
  { countryCode: 'AE', prefix: '/en-ae', name: 'UAE', shortName: 'UAE', flag: '🇦🇪', currency: 'AED' },
  { countryCode: 'CA', prefix: '/en-ca', name: 'Canada', shortName: 'Canada', flag: '🇨🇦', currency: 'CAD' },
  { countryCode: 'AU', prefix: '/en-au', name: 'Australia', shortName: 'Australia', flag: '🇦🇺', currency: 'AUD' },
]

function resolveRegionCurrencyEntry(countryCode) {
  if (!countryCode) return null
  const upper = String(countryCode).toUpperCase().trim()
  const alias = upper === 'UK' ? 'GB' : upper === 'USA' ? 'US' : upper === 'UAE' ? 'AE' : upper
  return REGION_CURRENCY_META.find((r) => r.countryCode === alias) || REGION_CURRENCY_META[2]
}

export function formatConvertedPriceClean(pkrAmount, currencyCode = 'PKR') {
  const num = Number(pkrAmount)
  if (!num || Number.isNaN(num)) return ''
  const target = String(currencyCode || 'PKR').toUpperCase()
  if (target === 'PKR') return `PKR ${num.toLocaleString('en-PK')}`
  const rate = CURRENCY_RATES[target] || CURRENCY_RATES.USD
  const converted = num * rate
  const loc = LOCALES.find((l) => l.currency === target) || DEFAULT_LOCALE
  const formatted = converted < 20 ? converted.toFixed(2) : Math.round(converted).toLocaleString()
  return `${loc.currencySymbol}${formatted} ${target}`
}

/** Potli Favours (TPS-F-01): 350 PKR (PK) / 500 PKR (other countries) */
export function getPotliStartingPrice(countryCode) {
  const entry = resolveRegionCurrencyEntry(countryCode)
  if (!entry) return null
  const pkr = entry.countryCode === 'PK' ? 350 : 500
  const converted = formatConvertedPriceClean(pkr, entry.currency)
  return {
    ...entry,
    pkr,
    pkrLabel: `PKR ${pkr}`,
    converted,
    compactLabel: converted,
  }
}

export const POTLI_ALL_COUNTRY_PRICES = REGION_CURRENCY_META.map((entry) => {
  const pkr = entry.countryCode === 'PK' ? 350 : 500
  return {
    ...entry,
    pkr,
    converted: formatConvertedPriceClean(pkr, entry.currency),
  }
})

/** Animated Digital / E-Invites: 15,000 PKR (PK) / 20,000 PKR (other regions) */
export function getAnimatedInvitePricing(countryCode) {
  const entry = resolveRegionCurrencyEntry(countryCode)
  if (!entry) return null
  const pkr = entry.countryCode === 'PK' ? 15000 : 20000
  const converted = formatConvertedPriceClean(pkr, entry.currency)
  return {
    ...entry,
    pkr,
    pkrLabel: `PKR ${pkr.toLocaleString('en-PK')}`,
    converted,
  }
}

export const ANIMATED_ALL_COUNTRY_PRICES = REGION_CURRENCY_META.map((entry) => {
  const pkr = entry.countryCode === 'PK' ? 15000 : 20000
  return {
    ...entry,
    pkr,
    converted: formatConvertedPriceClean(pkr, entry.currency),
  }
})

/** Static Digital / E-Invites: PK (6k / 9k) | Other countries (9k / 12k) */
export const STATIC_DIGITAL_INCLUDES = [
  'PDF, JPEG, PNG (files)',
  'Sent to you on email and WhatsApp as well',
  'First pages/Initial pages are not included in this amount',
]

export function getStaticDigitalInvitePricing(countryCode) {
  const entry = resolveRegionCurrencyEntry(countryCode)
  if (!entry) return null
  const isPk = entry.countryCode === 'PK'
  const ourPkr = isPk ? 6000 : 9000
  const customPkr = isPk ? 9000 : 12000
  return {
    ...entry,
    ourPkr,
    customPkr,
    ourConverted: formatConvertedPriceClean(ourPkr, entry.currency),
    customConverted: formatConvertedPriceClean(customPkr, entry.currency),
    includes: STATIC_DIGITAL_INCLUDES,
  }
}

export const STATIC_DIGITAL_ALL_COUNTRY_PRICES = REGION_CURRENCY_META.map((entry) => {
  const isPk = entry.countryCode === 'PK'
  const ourPkr = isPk ? 6000 : 9000
  const customPkr = isPk ? 9000 : 12000
  return {
    ...entry,
    ourPkr,
    customPkr,
    ourConverted: formatConvertedPriceClean(ourPkr, entry.currency),
    customConverted: formatConvertedPriceClean(customPkr, entry.currency),
  }
})

/** Nikkahnama Certificates: 4,500 PKR (PK) / 6,500 PKR (other countries), Without frame, 12x18 in */
export function getNikkahnamaPricing(countryCode) {
  const entry = resolveRegionCurrencyEntry(countryCode)
  if (!entry) return null
  const pkr = entry.countryCode === 'PK' ? 4500 : 6500
  return {
    ...entry,
    pkr,
    pkrLabel: `PKR ${pkr.toLocaleString('en-PK')}`,
    converted: formatConvertedPriceClean(pkr, entry.currency),
    note: 'Without frame',
    size: '12 by 18 inches',
  }
}

export const NIKKAHNAMA_ALL_COUNTRY_PRICES = REGION_CURRENCY_META.map((entry) => {
  const pkr = entry.countryCode === 'PK' ? 4500 : 6500
  return {
    ...entry,
    pkr,
    converted: formatConvertedPriceClean(pkr, entry.currency),
  }
})


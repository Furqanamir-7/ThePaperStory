import { useEffect, useMemo } from 'react'
import { DEFAULT_OG_IMAGE, absoluteImageUrl, absoluteUrl } from '../utils/seo'
import { alternatesFor, getLocaleFromPath, isRegionalHubPath, ogLocaleFor } from '../config/locales'

const DEFAULT_KEYWORDS =
  'custom wedding invitations, wedding cards Pakistan, luxury Nikkahnama certificate, digital wedding invites WhatsApp, custom wax seals, wedding favours, bespoke packaging, Pakistani wedding cards UK USA UAE, Urdu calligraphy wedding cards'

function resolveOgImage(image) {
  if (!image || /\.(mp4|webm|mov)(\?.*)?$/i.test(String(image))) {
    return DEFAULT_OG_IMAGE
  }
  return absoluteImageUrl(image)
}

function upsertMeta(selector, attributes) {
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }

  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value)
  })
}

function upsertLink(rel, href, extra = {}) {
  let element = document.head.querySelector(`link[rel="${rel}"]${extra.hreflang ? `[hreflang="${extra.hreflang}"]` : ''}`)
  if (!element) {
    element = document.createElement('link')
    element.setAttribute('rel', rel)
    document.head.appendChild(element)
  }

  element.setAttribute('href', href)
  Object.entries(extra).forEach(([key, value]) => {
    element.setAttribute(key, value)
  })
}

export default function Seo({
  title,
  description,
  path = '/',
  image = DEFAULT_OG_IMAGE,
  keywords = '',
  jsonLd = [],
  noindex = false,
  includeAlternates = true,
}) {
  const canonical = absoluteUrl(path)
  const resolvedImage = resolveOgImage(image)
  const keywordsStr = Array.isArray(keywords) ? keywords.filter(Boolean).join(', ') : String(keywords || '')
  const resolvedKeywords = keywordsStr.trim() ? keywordsStr.trim() : DEFAULT_KEYWORDS
  const imageAlt = title && title.includes('The Paper Story') ? title : `${title} — The Paper Story`
  const activeLocale = getLocaleFromPath(path)
  const schemaKey = useMemo(() => JSON.stringify(jsonLd), [jsonLd])
  const schemas = useMemo(() => {
    const list = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : []
    return list
  }, [schemaKey])

  useEffect(() => {
    document.title = title
    document.documentElement.setAttribute('lang', activeLocale.htmlLang || 'en')

    upsertMeta('meta[name="description"]', { name: 'description', content: description })
    upsertMeta('meta[name="keywords"]', { name: 'keywords', content: resolvedKeywords })
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large',
    })

    upsertLink('canonical', canonical)

    // Replace existing hreflang alternate tags cleanly so stale alternates never persist across routes
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove())

    if (includeAlternates && !noindex && isRegionalHubPath(path)) {
      try {
        const alternates = alternatesFor(path)
        Object.entries(alternates).forEach(([lang, href]) => {
          upsertLink('alternate', href, { hreflang: lang })
        })
      } catch (err) {
        upsertLink('alternate', canonical, { hreflang: 'x-default' })
      }
    } else if (!noindex) {
      upsertLink('alternate', canonical, { hreflang: 'x-default' })
    }

    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' })
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'The Paper Story' })
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: ogLocaleFor(activeLocale) })
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: title })
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: resolvedImage })
    upsertMeta('meta[property="og:image:alt"]', {
      property: 'og:image:alt',
      content: imageAlt,
    })

    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' })
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: title })
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description })
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: resolvedImage })

    const existing = document.head.querySelectorAll('script[data-seo-jsonld="true"]')
    existing.forEach((node) => node.remove())

    schemas.forEach((schema, index) => {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-jsonld', 'true')
      script.setAttribute('data-seo-index', String(index))
      script.textContent = JSON.stringify(schema)
      document.head.appendChild(script)
    })
  }, [title, description, resolvedKeywords, canonical, path, activeLocale.htmlLang, activeLocale.code, resolvedImage, imageAlt, noindex, includeAlternates, schemaKey, schemas])

  return null
}

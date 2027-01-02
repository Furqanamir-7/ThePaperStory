import { seoMiddleware } from "../lib/seo-middleware.js";

const SUPABASE_URL = 'https://cldmkkbrovisonhgugvl.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZG1ra2Jyb3Zpc29uaGd1Z3ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzODQwODUsImV4cCI6MjEwODk2MDA4NX0.Bk6Xk5MC-X6fmxbrDepYdfIbCDcZKtM_cL2ieeu-6bg'
const SITE_URL = 'https://www.thepaperstory.store'

const PRODUCT_PATH_RE = /^\/(?:(?:en-[a-z]{2}|uk|us|pk|ae|ca|au|eu)\/)?(?:product|p|design)\/([^/?#]+)\/?$/i

// A malformed code such as "50%" must not crash the page
function safeDecode(value) {
  const text = String(value || '')
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function productTitle(product) {
  return product.name
    ? `${product.name} — Bespoke ${product.category || 'Stationery'} | The Paper Story`
    : null
}

// The URL has no prerendered page. If the product is live in Supabase, either
// redirect to its main URL or serve the app with this product's own tags.
async function handleMissingProduct(context, url, rawCode, notFound) {
  const { request, env } = context
  const product = await fetchProductMeta(env, rawCode)
  const code = product && String(product.code || product.sku || '')
  if (!code) return notFound

  const path = `/product/${encodeURIComponent(code)}`
  const isMainUrl = /^\/product\//.test(url.pathname) && safeDecode(rawCode) === code
  if (!isMainUrl) return Response.redirect(new URL(path + url.search, url).href, 301)

  const shell = await env.ASSETS.fetch(new Request(new URL('/app-shell', url), { method: request.method }))
  if (!shell.ok) return notFound

  const title = productTitle(product) || 'The Paper Story'
  const image =
    resolveMetaImageUrl(product.images?.[0] || product.image, code, product.updatedAt) || `${SITE_URL}/og-image.png`
  const tags = [
    `<link rel="canonical" href="${escapeAttr(SITE_URL + path)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${escapeAttr(SITE_URL + path)}">`,
    `<meta property="og:title" content="${escapeAttr(title)}">`,
    `<meta property="og:image" content="${escapeAttr(image)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`,
    `<meta name="twitter:image" content="${escapeAttr(image)}">`,
  ].join('')

  return new HTMLRewriter()
    .on('title', { element: (el) => { el.setInnerContent(title) } })
    .on('meta[name="robots"]', {
      element: (el) => { el.setAttribute('content', 'index,follow,max-image-preview:large') },
    })
    .on('head', { element: (el) => { el.append(tags, { html: true }) } })
    .transform(shell)
}

function resolveMetaImageUrl(rawImg, code, updatedAt) {
  if (!rawImg || typeof rawImg !== 'string') return null
  if (rawImg === '__data__' || rawImg.startsWith('data:image/')) {
    const v = encodeURIComponent(updatedAt || '1')
    return `${SITE_URL}/api/og-image?code=${encodeURIComponent(code)}&v=${v}`
  }
  if (/\.(mp4|webm|mov)(\?.*)?$/i.test(rawImg)) return null
  if (rawImg.startsWith('http://') || rawImg.startsWith('https://')) return rawImg
  const normalized = rawImg.startsWith('/') ? rawImg : `/${rawImg}`
  return `${SITE_URL}${normalized}`
}

// Hidden, draft and deleted products must never be served or redirected to
function isPublicProduct(p, deletedIds) {
  if (!p || p.hidden === true || p.isHidden === true || p.deleted === true) return false
  if (['draft', 'hidden', 'archived', 'inactive', 'deleted'].includes(String(p.status || '').trim().toLowerCase())) {
    return false
  }
  return ![p.id, p.code, p.sku].some((v) => v != null && deletedIds.has(String(v).toLowerCase()))
}

function findMatchingItem(data, list, clean) {
  if (!Array.isArray(list)) return null
  const deleted = Array.isArray(data?.deletedProductIds) ? data.deletedProductIds : []
  const deletedIds = new Set(deleted.map((v) => String(v).toLowerCase()))
  return list.find((p) => {
    if (!isPublicProduct(p, deletedIds)) return false
    const pCode = String(p.code || '').toLowerCase()
    const pSku = String(p.sku || '').toLowerCase()
    const pId = String(p.id || '').toLowerCase()
    const pSlug = String(p.slug || '').toLowerCase()
    return pCode === clean || pSku === clean || pId === clean || pSlug === clean
  })
}

async function fetchProductMeta(env, rawCode) {
  const baseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || SUPABASE_URL
  const apiKey = env?.VITE_SUPABASE_ANON_KEY || env?.SUPABASE_ANON_KEY || SUPABASE_ANON_KEY
  const clean = safeDecode(rawCode).trim().toLowerCase()
  if (!clean) return null

  const headers = {
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`,
  }

  // 1. Fast ~18 KB lookup row (sub-150ms)
  const metaCtrl = new AbortController()
  const metaTimer = setTimeout(() => metaCtrl.abort(), 3000)
  try {
    const res = await fetch(
      `${baseUrl}/rest/v1/store_catalog?id=eq.live_store_meta_images&select=data`,
      { headers, signal: metaCtrl.signal }
    )
    if (res.ok) {
      const rows = await res.json()
      const data = rows?.[0]?.data
      const match = findMatchingItem(data, data?.items, clean)
      if (match) return match
    }
  } catch (e) {
    // fallback to full catalog below
  } finally {
    clearTimeout(metaTimer)
  }

  // 2. Fallback to full catalog if meta index isn't seeded yet
  const fullCtrl = new AbortController()
  const fullTimer = setTimeout(() => fullCtrl.abort(), 5000)
  try {
    const res = await fetch(
      `${baseUrl}/rest/v1/store_catalog?id=eq.live_store_catalog&select=data`,
      { headers, signal: fullCtrl.signal }
    )
    if (!res.ok) return null
    const rows = await res.json()
    const data = rows?.[0]?.data
    return findMatchingItem(data, data?.products, clean)
  } catch (e) {
    return null
  } finally {
    clearTimeout(fullTimer)
  }
}

const MERGED_PRODUCT_REDIRECTS = {
  'tps-wi-41': '/product/TPS-WI-18',
  'tps-wi-51': '/product/TPS-WI-18',
  'tps-wi-50': '/product/TPS-WI-01',
  'tps-wi-57': '/product/TPS-WI-33',
  'tps-wi-58': '/product/TPS-WI-29',
  'tps-wi-44': '/product/TPS-WI-02',
  'tps-wi-53': '/product/TPS-WI-04',
  'tps-wi-43': '/product/TPS-WI-16',
  'tps-wi-45': '/product/TPS-WI-36',
  'tps-wi-37': '/product/TPS-WI-22',
  'tps-wi-46': '/product/TPS-WI-22',
  'tps-wi-38': '/product/TPS-WI-23',
  'tps-wi-42': '/product/TPS-WI-35',
  'tps-wi-48': '/product/TPS-WI-28',
  'tps-wi-49': '/product/TPS-WI-30',
  'tps-wi-64': '/product/TPS-WI-32',
  'tps-wi-63': '/product/TPS-WI-31',
  'tps-pk-05': '/product/TPS-PK-03',
  'tps-pk-08': '/product/TPS-PK-06',
  'tps-pk-09': '/product/TPS-PK-06',
  'tps-pk-10': '/product/TPS-PK-06',
  'tps-pk-14': '/product/TPS-PK-11',
  'tps-pk-18': '/product/TPS-PK-16',
  'tps-pk-19': '/product/TPS-PK-16',
  'tps-ee-11': '/product/TPS-GC-01',
  'tps-get-11': '/product/TPS-GC-01',
}

const EU_GEO_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'NO', 'CH', 'IS',
  'LI', 'AD', 'MC', 'SM', 'VA', 'AL', 'BA', 'MD', 'ME', 'MK',
  'RS', 'UA', 'XK',
])

function resolveCfSupportedCountry(request) {
  const raw = String(request.cf?.country || request.headers.get('cf-ipcountry') || '').trim().toUpperCase()
  if (!raw || raw === 'XX' || raw === 'T1') return null
  if (raw === 'UK') return 'GB'
  if (raw === 'PK' || raw === 'GB' || raw === 'US' || raw === 'AU' || raw === 'AE' || raw === 'CA') return raw
  if (EU_GEO_COUNTRIES.has(raw)) return 'EU'
  return 'US'
}

function attachCfCountryCookie(response, request) {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('text/html')) return response
  const country = resolveCfSupportedCountry(request)
  if (!country) return response
  const headers = new Headers(response.headers)
  headers.append('Set-Cookie', `tps_cf_country=${country}; Max-Age=3600; Path=/; SameSite=Lax`)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

async function existing(context) {
  const { request, next, env } = context
  const url = new URL(request.url)

  // Consolidate apex domain (thepaperstory.store) onto canonical www.thepaperstory.store
  if (
    url.hostname === 'thepaperstory.store' &&
    (request.method === 'GET' || request.method === 'HEAD') &&
    !url.pathname.startsWith('/api/')
  ) {
    const target = new URL(url.href)
    target.hostname = 'www.thepaperstory.store'
    return Response.redirect(target.toString(), 301)
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return next()

  const match = url.pathname.match(PRODUCT_PATH_RE)
  if (match) {
    const redirectTarget = MERGED_PRODUCT_REDIRECTS[safeDecode(match[1]).trim().toLowerCase()]
    if (redirectTarget) {
      return Response.redirect(new URL(redirectTarget + url.search, url).href, 301)
    }
  }
  const queryCode = url.searchParams.get('code') || url.searchParams.get('item') || url.searchParams.get('design')
  if (!match && !queryCode) {
    const res = await next()
    return attachCfCountryCookie(res, request)
  }

  const response = await next()
  if (response.status === 404 && match) {
    const handled = await handleMissingProduct(context, url, match[1], response)
    return attachCfCountryCookie(handled, request)
  }

  // Preserve non-200 status codes & headers (e.g. 301, 308, 404) untouched
  if (response.status !== 200 || request.method === 'HEAD') return response

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('text/html')) return response

  const rawCode = match ? match[1] : queryCode
  const product = await fetchProductMeta(env, rawCode)
  if (!product) return attachCfCountryCookie(response, request)

  const productCode = product.code || product.sku || rawCode
  const firstImg = product.images?.[0] || product.image
  const metaImage = resolveMetaImageUrl(firstImg, productCode, product.updatedAt)
  const metaTitle = productTitle(product)

  if (!metaImage && !metaTitle) return attachCfCountryCookie(response, request)

  let rewriter = new HTMLRewriter()
  if (metaImage) {
    rewriter = rewriter
      .on('meta[property="og:image"]', {
        element(el) {
          el.setAttribute('content', metaImage)
        },
      })
      .on('meta[name="twitter:image"]', {
        element(el) {
          el.setAttribute('content', metaImage)
        },
      })
  }

  if (metaTitle) {
    rewriter = rewriter
      .on('title', {
        element(el) {
          el.setInnerContent(metaTitle)
        },
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', metaTitle)
        },
      })
      .on('meta[name="twitter:title"]', {
        element(el) {
          el.setAttribute('content', metaTitle)
        },
      })
      .on('meta[property="og:image:alt"]', {
        element(el) {
          el.setAttribute('content', metaTitle)
        },
      })
  }

  return attachCfCountryCookie(rewriter.transform(response), request)
}

export const onRequest = [existing, seoMiddleware];

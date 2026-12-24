const SUPABASE_URL = 'https://cldmkkbrovisonhgugvl.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZG1ra2Jyb3Zpc29uaGd1Z3ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzODQwODUsImV4cCI6MjEwODk2MDA4NX0.Bk6Xk5MC-X6fmxbrDepYdfIbCDcZKtM_cL2ieeu-6bg'
const SITE_URL = 'https://www.thepaperstory.store'

const PRODUCT_PATH_RE = /^\/(?:(?:en-[a-z]{2}|uk|us|pk|ae|ca|au|eu)\/)?(?:product|p|design)\/([^/?#]+)\/?$/i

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

function findMatchingItem(list, clean) {
  if (!Array.isArray(list)) return null
  return list.find((p) => {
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
  const clean = decodeURIComponent(String(rawCode || '')).trim().toLowerCase()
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
      const items = rows?.[0]?.data?.items
      const match = findMatchingItem(items, clean)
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
    return findMatchingItem(rows?.[0]?.data?.products, clean)
  } catch (e) {
    return null
  } finally {
    clearTimeout(fullTimer)
  }
}

export async function onRequest(context) {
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

  if (request.method !== 'GET') return next()

  const match = url.pathname.match(PRODUCT_PATH_RE)
  const queryCode = url.searchParams.get('code') || url.searchParams.get('item') || url.searchParams.get('design')
  if (!match && !queryCode) return next()

  const response = await next()
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('text/html')) return response

  const rawCode = match ? match[1] : queryCode
  const product = await fetchProductMeta(env, rawCode)
  if (!product) return response

  const productCode = product.code || product.sku || rawCode
  const firstImg = product.images?.[0] || product.image
  const metaImage = resolveMetaImageUrl(firstImg, productCode, product.updatedAt)
  const metaTitle = product.name
    ? `${product.name} — Bespoke ${product.category || 'Stationery'} | The Paper Story`
    : null

  if (!metaImage && !metaTitle) return response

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

  return rewriter.transform(response)
}

const SUPABASE_URL = 'https://cldmkkbrovisonhgugvl.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZG1ra2Jyb3Zpc29uaGd1Z3ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzODQwODUsImV4cCI6MjEwODk2MDA4NX0.Bk6Xk5MC-X6fmxbrDepYdfIbCDcZKtM_cL2ieeu-6bg'
const SITE_URL = 'https://www.thepaperstory.store'

function matchProduct(products, rawCode) {
  const clean = decodeURIComponent(String(rawCode || '')).trim().toLowerCase()
  if (!clean || !Array.isArray(products)) return null
  return products.find((p) => {
    const pCode = String(p.code || '').toLowerCase()
    const pSku = String(p.sku || '').toLowerCase()
    const pId = String(p.id || '').toLowerCase()
    const pSlug = String(p.slug || '').toLowerCase()
    return pCode === clean || pSku === clean || pId === clean || pSlug === clean
  })
}

function decodeBase64DataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
  if (!match) return null
  const mimeType = match[1]
  const binaryStr = atob(match[2])
  const bytes = new Uint8Array(binaryStr.length)
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i)
  }
  return { mimeType, bytes }
}

async function fetchRowData(env, id) {
  const baseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || SUPABASE_URL
  const apiKey = env?.VITE_SUPABASE_ANON_KEY || env?.SUPABASE_ANON_KEY || SUPABASE_ANON_KEY
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    const res = await fetch(
      `${baseUrl}/rest/v1/store_catalog?id=eq.${encodeURIComponent(id)}&select=data`,
      {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
      }
    )
    if (!res.ok) return null
    const rows = await res.json()
    return rows?.[0]?.data || null
  } catch (e) {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function onRequest(context) {
  const url = new URL(context.request.url)
  const code = url.searchParams.get('code') || ''
  if (!code) {
    return Response.redirect(`${SITE_URL}/og-image.png`, 302)
  }

  const catalog = await fetchRowData(context.env, 'live_store_catalog')
  const product = matchProduct(catalog?.products, code)
  const firstImg = product?.images?.[0] || product?.image || ''

  if (typeof firstImg === 'string' && firstImg.startsWith('data:image/')) {
    const decoded = decodeBase64DataUrl(firstImg)
    if (decoded) {
      return new Response(decoded.bytes, {
        status: 200,
        headers: {
          'Content-Type': decoded.mimeType,
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
        },
      })
    }
  }

  const mediaMatch = typeof firstImg === 'string'
    ? firstImg.match(/\/api\/media\?id=([a-zA-Z0-9_-]+)/)
    : null
  if (mediaMatch && /^media_[a-zA-Z0-9_-]{4,80}$/.test(mediaMatch[1])) {
    const mediaRow = await fetchRowData(context.env, mediaMatch[1])
    const decoded = decodeBase64DataUrl(mediaRow?.dataUrl)
    if (decoded) {
      return new Response(decoded.bytes, {
        status: 200,
        headers: {
          'Content-Type': decoded.mimeType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    }
  }

  if (typeof firstImg === 'string' && firstImg.startsWith('http')) {
    return Response.redirect(firstImg, 302)
  }

  if (typeof firstImg === 'string' && firstImg.startsWith('/')) {
    return context.env.ASSETS.fetch(new Request(new URL(firstImg, url.origin)))
  }

  return context.env.ASSETS.fetch(new Request(new URL('/og-image.png', url.origin)))
}

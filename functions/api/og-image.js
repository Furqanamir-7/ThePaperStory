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

async function fetchLiveCatalog(env) {
  const baseUrl = env?.VITE_SUPABASE_URL || env?.SUPABASE_URL || SUPABASE_URL
  const apiKey = env?.VITE_SUPABASE_ANON_KEY || env?.SUPABASE_ANON_KEY || SUPABASE_ANON_KEY
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)
  try {
    const res = await fetch(
      `${baseUrl}/rest/v1/store_catalog?id=eq.live_store_catalog&select=data`,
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

  const catalog = await fetchLiveCatalog(context.env)
  const product = matchProduct(catalog?.products, code)
  const firstImg = product?.images?.[0] || product?.image || ''

  if (typeof firstImg === 'string' && firstImg.startsWith('data:image/')) {
    const match = firstImg.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
    if (match) {
      const mimeType = match[1]
      const b64 = match[2]
      const binaryStr = atob(b64)
      const bytes = new Uint8Array(binaryStr.length)
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i)
      }
      return new Response(bytes, {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=600',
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

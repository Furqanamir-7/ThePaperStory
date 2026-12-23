const SUPABASE_URL = 'https://cldmkkbrovisonhgugvl.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZG1ra2Jyb3Zpc29uaGd1Z3ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzODQwODUsImV4cCI6MjEwODk2MDA4NX0.Bk6Xk5MC-X6fmxbrDepYdfIbCDcZKtM_cL2ieeu-6bg'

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

export async function onRequest(context) {
  const url = new URL(context.request.url)
  const rawId = (url.searchParams.get('id') || '').trim()

  if (!/^media_[a-zA-Z0-9_-]{4,80}$/.test(rawId)) {
    return new Response('Invalid media id', { status: 400 })
  }

  const baseUrl = context.env?.VITE_SUPABASE_URL || context.env?.SUPABASE_URL || SUPABASE_URL
  const apiKey = context.env?.VITE_SUPABASE_ANON_KEY || context.env?.SUPABASE_ANON_KEY || SUPABASE_ANON_KEY

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 7000)

  try {
    const res = await fetch(
      `${baseUrl}/rest/v1/store_catalog?id=eq.${encodeURIComponent(rawId)}&select=data`,
      {
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
        },
        signal: controller.signal,
      }
    )

    if (!res.ok) {
      return new Response('Media fetch error', { status: 502 })
    }

    const rows = await res.json()
    const dataUrl = rows?.[0]?.data?.dataUrl
    const decoded = decodeBase64DataUrl(dataUrl)
    if (!decoded) {
      return new Response('Media not found', { status: 404 })
    }

    return new Response(decoded.bytes, {
      status: 200,
      headers: {
        'Content-Type': decoded.mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (err) {
    return new Response('Media timeout', { status: 504 })
  } finally {
    clearTimeout(timer)
  }
}

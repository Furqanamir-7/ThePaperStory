const EU_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'NO', 'CH', 'IS',
  'LI', 'AD', 'MC', 'SM', 'VA', 'AL', 'BA', 'MD', 'ME', 'MK',
  'RS', 'UA', 'XK',
])

const DIRECT_COUNTRIES = new Set(['PK', 'GB', 'US', 'AU', 'AE', 'CA'])

function mapCfCountry(raw) {
  const iso = String(raw || '').trim().toUpperCase()
  if (!iso || iso === 'XX' || iso === 'T1') return null
  if (iso === 'UK') return 'GB'
  if (DIRECT_COUNTRIES.has(iso)) return iso
  if (EU_COUNTRIES.has(iso)) return 'EU'
  return 'US'
}

export async function onRequestGet({ request }) {
  const rawCountry = String(request.cf?.country || request.headers.get('cf-ipcountry') || '').trim().toUpperCase() || null
  const country = mapCfCountry(rawCountry)
  return new Response(
    JSON.stringify({ country, rawCountry }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  )
}

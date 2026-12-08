import { writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getAllSitemapPaths, shopCategories } from '../src/data/products.js'
import { alternatesFor, LOCALES, localeUrl } from '../src/config/locales.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SITE_URL = 'https://www.thepaperstory.store'

const priorityForPath = (path) => {
  if (path === '/') return '1.0'
  if (LOCALES.some((l) => l.prefix && path === l.prefix)) return '0.95'
  if (path === '/shop' || path.endsWith('/shop')) return '0.9'
  if (path === '/shipping' || path.endsWith('/shipping')) return '0.85'
  if (path.startsWith('/shop/') && path.split('/').length === 3) return '0.85'
  if (path.includes('/shop/')) return '0.8'
  return '0.75'
}

// Regional hub base paths get full reciprocal hreflang alternates AND dedicated <url> entries
const regionalBasePaths = new Set([
  '/',
  '/about',
  '/contact',
  '/shop',
  '/shipping',
  ...shopCategories.map((c) => `/shop/${c.slug}`),
])

const basePaths = getAllSitemapPaths().sort((a, b) => a.localeCompare(b))
const entryMap = new Map()

for (const basePath of basePaths) {
  const isHub = regionalBasePaths.has(basePath)
  entryMap.set(basePath, { loc: `${SITE_URL}${basePath}`, basePath, isHub })

  if (isHub) {
    for (const loc of LOCALES) {
      if (!loc.prefix) continue
      const localized = basePath === '/' ? loc.prefix : `${loc.prefix}${basePath}`
      entryMap.set(localized, {
        loc: localeUrl(loc, basePath),
        basePath,
        isHub: true,
      })
    }
  }
}

const entries = [...entryMap.values()].sort((a, b) => a.loc.localeCompare(b.loc))

const urls = entries
  .map(({ loc, basePath, isHub }) => {
    const alternateTags = isHub
      ? Object.entries(alternatesFor(basePath))
          .map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`)
          .join('\n') + '\n'
      : ''

    const relPath = loc.replace(SITE_URL, '') || '/'
    return `  <url>
    <loc>${loc}</loc>
${alternateTags}    <changefreq>weekly</changefreq>
    <priority>${priorityForPath(relPath)}</priority>
  </url>`
  })
  .join('\n')

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`

const outputPath = resolve(__dirname, '../public/sitemap.xml')
writeFileSync(outputPath, xml, 'utf8')
console.log(`Generated sitemap with ${entries.length} URLs (canonical catalog + localized regional hubs) → public/sitemap.xml`)

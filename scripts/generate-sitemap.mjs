import { writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getAllSitemapPaths, products, shopCategories } from '../src/data/products.js'
import { alternatesFor, LOCALES, REGIONAL_HUB_BASE_PATHS, localeUrl } from '../src/config/locales.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SITE_URL = 'https://www.thepaperstory.store'
const BUILD_DATE = new Date().toISOString().slice(0, 10)

const xmlEscape = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const isImageFile = (src = '') =>
  typeof src === 'string' && !/\.(mp4|webm|mov)(\?.*)?$/i.test(src)

const toAbsImage = (src) => {
  if (!src) return null
  if (src.startsWith('http://') || src.startsWith('https://')) return src
  return `${SITE_URL}${src.startsWith('/') ? src : `/${src}`}`
}

// Map product & category image URLs for Google Image Sitemap indexing
const imagesByPath = new Map()
for (const p of products) {
  const code = p.code || p.sku || p.id
  if (!code) continue
  const pPath = `/product/${encodeURIComponent(code)}`
  const imgs = (p.images?.length ? p.images : [p.image])
    .filter(isImageFile)
    .map(toAbsImage)
    .filter(Boolean)
    .slice(0, 12)
  if (imgs.length) {
    imagesByPath.set(
      pPath,
      imgs.map((loc, idx) => ({
        loc,
        title: `${p.name} — ${p.category || 'Bespoke Stationery'}${imgs.length > 1 ? ` (${idx + 1})` : ''} | The Paper Story`,
      }))
    )
  }
}

for (const c of shopCategories) {
  if (c.image && isImageFile(c.image)) {
    const abs = toAbsImage(c.image)
    if (abs) {
      imagesByPath.set(`/shop/${c.slug}`, [
        { loc: abs, title: `${c.label} — Custom Collection | The Paper Story` },
      ])
    }
  }
}

const priorityForPath = (path) => {
  if (path === '/') return '1.0'
  if (LOCALES.some((l) => l.prefix && path === l.prefix)) return '0.95'
  if (path === '/shop' || path.endsWith('/shop')) return '0.9'
  if (path === '/shop/wedding-invitations' || path.endsWith('/shop/wedding-invitations')) return '0.9'
  if (path === '/shipping' || path.endsWith('/shipping')) return '0.85'
  if (path.startsWith('/shop/') && path.split('/').length === 3) return '0.85'
  if (path.startsWith('/product/')) return '0.8'
  if (path === '/privacy-policy' || path === '/terms') return '0.3'
  if (path.includes('/shop/')) return '0.8'
  return '0.75'
}

const basePaths = getAllSitemapPaths().sort((a, b) => a.localeCompare(b))
const entryMap = new Map()

for (const basePath of basePaths) {
  const isHub = REGIONAL_HUB_BASE_PATHS.has(basePath)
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
let totalImagesIndexed = 0

const urls = entries
  .map(({ loc, basePath, isHub }) => {
    const alternateTags = isHub
      ? Object.entries(alternatesFor(basePath))
          .map(([lang, href]) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${xmlEscape(href)}"/>`)
          .join('\n') + '\n'
      : ''

    const relPath = loc.replace(SITE_URL, '') || '/'
    const pageImages = imagesByPath.get(relPath) || []
    totalImagesIndexed += pageImages.length
    const imageTags = pageImages.length
      ? pageImages
          .map(
            (img) => `    <image:image>
      <image:loc>${xmlEscape(img.loc)}</image:loc>
      <image:title>${xmlEscape(img.title)}</image:title>
    </image:image>`
          )
          .join('\n') + '\n'
      : ''

    return `  <url>
    <loc>${xmlEscape(loc)}</loc>
    <lastmod>${BUILD_DATE}</lastmod>
${alternateTags}${imageTags}    <changefreq>weekly</changefreq>
    <priority>${priorityForPath(relPath)}</priority>
  </url>`
  })
  .join('\n')

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls}
</urlset>
`

const outputPath = resolve(__dirname, '../public/sitemap.xml')
writeFileSync(outputPath, xml, 'utf8')
console.log(`Generated sitemap with ${entries.length} URLs & ${totalImagesIndexed} images → public/sitemap.xml`)

import http from 'node:http'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = resolve(__dirname, '..')
const DIST_DIR = resolve(ROOT_DIR, 'dist')
const SITEMAP_PATH = resolve(ROOT_DIR, 'public/sitemap.xml')
const SITE_URL = 'https://www.thepaperstory.store'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
}

function findChromeExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean)

  for (const path of candidates) {
    if (existsSync(path)) return path
  }
  return null
}

function getRoutesFromSitemap() {
  const xml = readFileSync(SITEMAP_PATH, 'utf8')
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].trim())
  const routes = new Set(['/'])
  for (const loc of locs) {
    if (!loc.startsWith(SITE_URL)) continue
    const rel = loc.slice(SITE_URL.length) || '/'
    routes.add(rel)
  }
  return [...routes]
}

function startStaticServer(templateHtml) {
  return new Promise((resolvePromise) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0])
      const ext = extname(urlPath).toLowerCase()
      if (ext && MIME_TYPES[ext]) {
        const filePath = join(DIST_DIR, urlPath)
        if (existsSync(filePath) && statSync(filePath).isFile()) {
          res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] })
          res.end(readFileSync(filePath))
          return
        }
        res.writeHead(404)
        res.end('Not found')
        return
      }

      // Always serve the clean Vite SPA template during prerendering
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(templateHtml)
    })

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${addr.port}` })
    })
  })
}

async function main() {
  const chromePath = findChromeExecutable()
  if (!chromePath) {
    console.warn('⚠️  Chrome executable not found — skipping static HTML prerendering.')
    return
  }

  let playwright
  try {
    playwright = await import('playwright')
  } catch (err) {
    console.warn('⚠️  Playwright not installed — skipping static HTML prerendering.')
    return
  }

  const templatePath = join(DIST_DIR, 'index.html')
  if (!existsSync(templatePath)) {
    throw new Error('dist/index.html missing — run vite build first')
  }
  const templateHtml = readFileSync(templatePath, 'utf8')
  const routes = getRoutesFromSitemap()

  const { server, baseUrl } = await startStaticServer(templateHtml)
  const browser = await playwright.chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })

  console.log(`🔎 Prerendering ${routes.length} routes into static HTML for Googlebot & social previews...`)

  const CONCURRENCY = 6
  let completed = 0
  let failed = 0

  async function worker(queue) {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
    })
    const page = await context.newPage()

    // Abort non-essential external/media requests so rendering completes cleanly in milliseconds
    await page.route('**/*', (route) => {
      const reqUrl = route.request().url()
      if (!reqUrl.startsWith(baseUrl)) {
        return route.abort()
      }
      const cleanPath = reqUrl.split('?')[0].toLowerCase()
      if (/\.(mp4|webm|mov|png|jpg|jpeg|webp|gif|ico|woff2?)$/.test(cleanPath)) {
        return route.abort()
      }
      return route.continue()
    })

    while (queue.length > 0) {
      const routePath = queue.shift()
      try {
        const expectedCanonical = routePath.startsWith('/product/')
          ? `${SITE_URL}${routePath}`
          : routePath === '/'
            ? `${SITE_URL}/`
            : `${SITE_URL}${routePath}`

        await page.goto(`${baseUrl}${routePath}`, { waitUntil: 'domcontentloaded', timeout: 15000 })
        await page.waitForFunction(
          (canon) => {
            const root = document.getElementById('root')
            const link = document.head.querySelector('link[rel="canonical"]')
            return Boolean(
              root &&
                root.children.length > 0 &&
                document.querySelector('main, h1') &&
                link &&
                link.getAttribute('href') === canon
            )
          },
          expectedCanonical,
          { timeout: 6000 }
        ).catch(() => {})

        // Small tick for React useEffect JSON-LD injection
        await page.waitForTimeout(30)

        let html = await page.content()
        if (html.includes('We are updating our luxury stationery collection')) {
          throw new Error(`GlobalErrorBoundary triggered on ${routePath}`)
        }
        if (!/^<!doctype html>/i.test(html)) {
          html = `<!doctype html>\n${html}`
        }

        const decodedPath = decodeURIComponent(routePath).replace(/^\/+|\/+$/g, '')
        const outFile = decodedPath ? join(DIST_DIR, `${decodedPath}.html`) : join(DIST_DIR, 'index.html')
        mkdirSync(dirname(outFile), { recursive: true })
        writeFileSync(outFile, html, 'utf8')
        completed++
      } catch (err) {
        failed++
        console.warn(`⚠️  Failed prerender for ${routePath}:`, err.message)
      }
    }

    await context.close()
  }

  const queue = [...routes]
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(queue)))

  await browser.close()
  server.close()
  console.log(`✅ Prerendered ${completed}/${routes.length} routes (${failed} failed)`)
}

main().catch((err) => {
  console.error('❌ Prerender error:', err)
  process.exit(1)
})

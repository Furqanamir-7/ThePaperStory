import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const SUPABASE_URL = 'https://cldmkkbrovisonhgugvl.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZG1ra2Jyb3Zpc29uaGd1Z3ZsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzODQwODUsImV4cCI6MjEwODk2MDA4NX0.Bk6Xk5MC-X6fmxbrDepYdfIbCDcZKtM_cL2ieeu-6bg'

function devMediaProxyPlugin() {
  return {
    name: 'dev-media-proxy',
    configureServer(server) {
      server.middlewares.use('/api/media', async (req, res, next) => {
        try {
          const url = new URL(req.url || '', 'http://localhost')
          const rawId = (url.searchParams.get('id') || '').trim()
          if (!/^media_[a-zA-Z0-9_-]{4,80}$/.test(rawId)) {
            res.statusCode = 400
            res.end('Invalid media id')
            return
          }
          const resp = await fetch(
            `${SUPABASE_URL}/rest/v1/store_catalog?id=eq.${encodeURIComponent(rawId)}&select=data`,
            {
              headers: {
                apikey: SUPABASE_ANON_KEY,
                Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
              },
            }
          )
          if (!resp.ok) {
            res.statusCode = 502
            res.end('Media fetch error')
            return
          }
          const rows = await resp.json()
          const dataUrl = rows?.[0]?.data?.dataUrl || ''
          const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/)
          if (!match) {
            res.statusCode = 404
            res.end('Media not found')
            return
          }
          res.statusCode = 200
          res.setHeader('Content-Type', match[1])
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
          res.end(Buffer.from(match[2], 'base64'))
        } catch (err) {
          next(err)
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devMediaProxyPlugin()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@supabase/')) return 'vendor-supabase'
            if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) {
              return 'vendor-react'
            }
          }
          if (id.includes('/src/data/')) return 'store-data'
        },
      },
    },
  },
})

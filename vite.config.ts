import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { released } from './src/content/release'

// Served from the domain root by default (Cloudflare Pages / Netlify). The GitHub Pages workflow
// sets BASE_PATH=/<repo>/ because Pages serves project sites from a subfolder.
const base = process.env.BASE_PATH ?? '/'

// The private app (repo rulingo-private) is this same code plus a private/ folder with copyrighted book pages
// and class notes with real names. It is built with RULINGO_PRIVATE=1; every other build resolves
// `virtual:private` to an empty module, so nothing from private/ can end up on the public site.
const PRIVATE = process.env.RULINGO_PRIVATE === '1'
if (PRIVATE && process.env.GITHUB_ACTIONS) throw new Error('The private app is never built on GitHub Actions (it would be published).')
if (PRIVATE && !existsSync('private')) throw new Error('RULINGO_PRIVATE=1 but there is no private/ folder here.')
const privateModule = fileURLToPath(new URL(PRIVATE ? './src/private/real.ts' : './src/private/none.ts', import.meta.url))

/** Lessons drafted ahead stay out of the bundle until released: smaller download, nothing to peek at. */
const onlyReleased = {
  name: 'only-released-lessons',
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!/\/content\/(chapters|extra)\/[^/]+\.json$/.test(id)) return
    const data = JSON.parse(code)
    if (!Array.isArray(data.lessons)) return
    data.lessons = data.lessons.filter((l: { id: string }) => released(l.id))
    if (Array.isArray(data.sneakIns)) data.sneakIns = data.sneakIns.filter((s: { lessonId?: string }) => !s.lessonId || released(s.lessonId))
    return { code: JSON.stringify(data), map: null }
  },
}

export default defineConfig({
  base,
  // Build stamp (visible as window.__BUILD__) — handy to confirm which version a phone is running.
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  // Content JSON is bundled into the main chunk on purpose (works offline, one request).
  build: { chunkSizeWarningLimit: 2000 },
  resolve: { alias: { 'virtual:private': privateModule } },
  plugins: [
    onlyReleased,
    react(),
    tailwindcss(),
    VitePWA({
      // 'prompt': we decide when to apply an update (src/lib/updates.ts), so a review is never interrupted.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: PRIVATE ? 'ру · privado' : 'ру · práctica de ruso',
        short_name: PRIVATE ? 'ру·p' : 'ру',
        description: 'Practica ruso con el contenido de Точка Ру A1',
        lang: 'es',
        theme_color: '#2f4a6d',
        background_color: '#f3f0e9',
        display: 'standalone',
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Only the Latin + Cyrillic font subsets are ever needed offline.
        globIgnores: ['**/*-arabic-*', '**/*-hebrew-*', 'audio/**'],
        // The main chunk carries all the released content and grows with every lesson (≈2 MB at 4.1).
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Recordings are fetched when first played, then kept for offline use.
        runtimeCaching: [
          { urlPattern: /\/audio\/manifest\.json$/, handler: 'NetworkFirst', options: { cacheName: 'audio-manifest' } },
          { urlPattern: /\/audio\/.*\.mp3$/, handler: 'CacheFirst', options: { cacheName: 'audio', expiration: { maxEntries: 4000 }, rangeRequests: true } },
          { urlPattern: /\/img\/vocab\/.*\.jpg$/, handler: 'CacheFirst', options: { cacheName: 'vocab-images', expiration: { maxEntries: 400 } } },
          { urlPattern: /\/img\/(murals|colour|food|scenes)\/.*\.(jpg|png)$/, handler: 'CacheFirst', options: { cacheName: 'mural-images', expiration: { maxEntries: 300 } } },
          // Class PDFs (both apps) and, in the private app, book pages and class screenshots (emitted as hashed assets).
          { urlPattern: /\/assets\/.*\.(jpg|jpeg|pdf)$/, handler: 'CacheFirst', options: { cacheName: 'private-assets', expiration: { maxEntries: 800 } } },
          // The PDF viewer's worker (pdf.js), fetched the first time a PDF is opened.
          { urlPattern: /\/assets\/pdf\.worker.*\.mjs$/, handler: 'CacheFirst', options: { cacheName: 'pdf-viewer', expiration: { maxEntries: 4 } } },
        ],
      },
    }),
  ],
})

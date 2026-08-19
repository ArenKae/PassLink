import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import basicSsl from '@vitejs/plugin-basic-ssl'

const DEV_PORT = 41823

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Dev-only self-signed HTTPS: crypto.subtle (used for client-side
    // encryption) requires a secure context, which covers HTTPS on any
    // host but only covers plain HTTP for the literal hostname
    // "localhost" — not a LAN IP. Without this, testing from a phone
    // over the LAN serves the "encryption unavailable" fallback instead
    // of the real create-link form. The cert is untrusted (self-signed),
    // so the browser shows a warning to click through once per device.
    basicSsl(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png'],
      manifest: {
        name: 'PassLink',
        short_name: 'PassLink',
        description: 'Self-destructing, expiring secret-sharing links.',
        theme_color: '#0d0d10',
        background_color: '#0d0d10',
        display: 'standalone',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  server: {
    port: DEV_PORT,
    strictPort: true,
    // Browsers block http:// fetches from an https:// page (mixed active
    // content) — this bites when testing from other devices on the LAN,
    // since the dev server itself is only reachable there over HTTPS (see
    // basicSsl() above). Proxying keeps the browser-facing call same-origin
    // HTTPS; the plain-HTTP hop to the API happens server-side in Vite,
    // which the browser never sees.
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  preview: {
    port: DEV_PORT,
    strictPort: true,
  },
})

import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relatieve paden: werkt op een eigen domein en in een submap, zoals GitHub Pages.
  base: './',
  define: { __BUILD__: JSON.stringify(new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Amsterdam' }).slice(0, 16)) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // De app registreert zelf, zie src/lib/update.ts.
      injectRegister: false,
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      workbox: { skipWaiting: true, clientsClaim: true, globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
      manifest: {
        name: 'Athlete OS 2027',
        short_name: 'Athlete OS',
        description: 'Elke maand één loop, op jouw tempo.',
        lang: 'nl',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#1a0d20',
        theme_color: '#1a0d20',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
})

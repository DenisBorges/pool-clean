import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

// O preview usa os mesmos cabeçalhos da produção para a CSP ser testada antes do deploy.
const productionHeaders = Object.fromEntries(
  (vercel.headers[0]?.headers ?? []).map((header) => [header.key, header.value]),
);

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Custo da piscina',
        short_name: 'Piscina',
        description: 'Calcule o custo de cada limpeza de piscina.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        theme_color: '#007486',
        background_color: '#007486',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,svg,png}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  preview: { headers: productionHeaders },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts'],
      exclude: ['src/domain/**/*.test.ts', 'src/domain/types.ts'],
      thresholds: { statements: 95, branches: 95, functions: 95, lines: 95 },
    },
  },
});

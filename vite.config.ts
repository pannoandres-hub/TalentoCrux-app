import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

const buildTarget = (process.env.VITE_BUILD_TARGET || 'all') as 'all' | 'public' | 'admin';

const publicAssets = [
  'manifest.webmanifest',
  'icon-192.svg',
  'icon-512.svg',
  'apple-touch-icon.png',
  'pwa-192x192.png',
  'pwa-512x512.png',
  'pwa-maskable-512x512.png',
];

const adminAssets = [
  'manifest-admin.webmanifest',
  'admin-icon.svg',
  'admin-apple-touch-icon.png',
  'admin-192x192.png',
  'admin-512x512.png',
  'admin-maskable-512x512.png',
];

const includeAssets =
  buildTarget === 'public'
    ? publicAssets
    : buildTarget === 'admin'
      ? adminAssets
      : [...publicAssets, ...adminAssets];

const rollupInput =
  buildTarget === 'public'
    ? { main: fileURLToPath(new URL('./index.html', import.meta.url)) }
    : buildTarget === 'admin'
      ? { admin: fileURLToPath(new URL('./admin/index.html', import.meta.url)) }
      : {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          admin: fileURLToPath(new URL('./admin/index.html', import.meta.url)),
        };

const outDir =
  buildTarget === 'public'
    ? 'dist-public'
    : buildTarget === 'admin'
      ? 'dist-admin'
      : 'dist';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'admin-trailing-slash-redirect',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/admin' || req.url?.startsWith('/admin?')) {
            const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
            res.statusCode = 302;
            res.setHeader('Location', `/admin/${q}`);
            res.end();
            return;
          }
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/admin' || req.url?.startsWith('/admin?')) {
            const q = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
            res.statusCode = 302;
            res.setHeader('Location', `/admin/${q}`);
            res.end();
            return;
          }
          next();
        });
      },
    },
    VitePWA({
      registerType: 'autoUpdate',
      manifest: false,
      includeAssets,
      workbox: {
        navigateFallback: null,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,webmanifest}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
  ],
  build: {
    outDir,
    rollupOptions: {
      input: rollupInput,
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});

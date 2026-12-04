import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    {
      name: 'serve-piper-wasm-raw',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const rawUrl = req.url?.split('?')[0] || '';
          if (!rawUrl.startsWith('/piper/')) {
            next();
            return;
          }
          const relName = path.basename(rawUrl);
          const candidatePath = path.resolve(__dirname, 'public', 'piper', relName);
          if (!fs.existsSync(candidatePath) || !fs.statSync(candidatePath).isFile()) {
            next();
            return;
          }
          if (relName.endsWith('.mjs') || relName.endsWith('.js')) {
            res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          } else if (relName.endsWith('.wasm')) {
            res.setHeader('Content-Type', 'application/wasm');
          } else if (relName.endsWith('.json')) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          } else {
            res.setHeader('Content-Type', 'application/octet-stream');
          }
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          fs.createReadStream(candidatePath).pipe(res);
        });
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      manifest: {
        id: '/',
        name: 'JARVIS AI Assistant',
        short_name: 'JARVIS',
        description: 'Personal AI assistant with Gemini multimodal chat, live voice & vision, native Android automation, PC companion bridge, and persistent memory.',
        theme_color: '#F6F2EA',
        background_color: '#F6F2EA',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Voice Call',
            short_name: 'Voice',
            description: 'Start a live hands-free voice call with JARVIS',
            url: '/?shortcut=voice',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Live Camera',
            short_name: 'Camera',
            description: 'Launch live camera vision with JARVIS',
            url: '/?shortcut=camera',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        globIgnores: ['**/piper/**'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallbackDenylist: [/^\/api\//, /^\/piper\//, /\.ps1$/i, /\.py$/i],
        runtimeCaching: [
          {
            urlPattern: /^\/piper\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'local-piper-wasm-cache',
              expiration: {
                maxEntries: 15,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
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
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/(?:@diffusionstudio\/piper-wasm|onnxruntime-web)@.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'piper-wasm-runtime-cache',
              expiration: {
                maxEntries: 20,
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
        enabled: false,
      },
    }),
  ],
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('firebase')) return 'vendor-firebase';
          if (id.includes('@google/genai')) return 'vendor-genai';
          if (id.includes('motion')) return 'vendor-motion';
          if (
            id.includes('highlight.js') ||
            id.includes('react-markdown') ||
            id.includes('rehype-') ||
            id.includes('remark-') ||
            id.includes('lowlight')
          ) {
            return 'vendor-markdown';
          }
          if (id.includes('lucide-react')) return 'vendor-icons';
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
  },
});

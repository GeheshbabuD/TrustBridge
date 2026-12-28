import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Empty prefix loads non-VITE_ values too; they stay in this config and never reach the browser bundle.
  const env = loadEnv(mode, rootDir, '')

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(rootDir, 'src') },
    },
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{js,jsx}'],
      setupFiles: ['src/test/setup.js'],
      restoreMocks: true,
      testTimeout: 20_000,
    },
    server: {
      port: 5173,
      // Fail instead of silently moving to another port: the backend CORS allowlist expects 5173.
      strictPort: true,
      proxy: {
        // Forwards /api/* to the backend during development (backend default: http://localhost:3000).
        '/api': {
          target: env.DEV_API_PROXY_TARGET || 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
  }
})

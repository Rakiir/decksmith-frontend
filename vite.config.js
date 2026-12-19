import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// In development, requests to /api are proxied to the backend so the browser
// never makes a cross-origin call (the Flask backend has no CORS headers).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_DEV_PROXY_TARGET || 'http://127.0.0.1:8080'

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
      },
    },
  }
})

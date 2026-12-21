import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite-plus'

const api = process.env.MAP_BUILDER_API
const proxied = { target: api, changeOrigin: true, ws: true, headers: { authorization: `Bearer ${process.env.MAP_BUILDER_TOKEN}` } }

const isolation = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: { proxy: api ? { '/api': proxied } : {}, headers: isolation },
  optimizeDeps: { exclude: ['@thenick775/mgba-wasm'] },
  worker: { format: 'es' },
  build: { rollupOptions: { input: ['index.html', 'script.html', 'login.html', 'play.html'] } },
  fmt: { singleQuote: true, semi: false, printWidth: 160, ignorePatterns: ['fixtures/**'] },
})

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite-plus'

const api = process.env.MAP_BUILDER_API
const proxied = { target: api, changeOrigin: true, ws: true, headers: { authorization: `Bearer ${process.env.MAP_BUILDER_TOKEN}` } }

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: { proxy: api ? { '/api': proxied } : {} },
  build: { rollupOptions: { input: ['index.html', 'script.html', 'login.html'] } },
  fmt: { singleQuote: true, semi: false, printWidth: 160, ignorePatterns: ['fixtures/**'] },
})

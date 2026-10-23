import { defineConfig, lazyPlugins } from 'vite-plus'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { mapDataHotReload } from './src/lib/hot-reload-plugin'
import { editorBridgePlugin } from './src/lib/editor-bridge-plugin'
import { aiChatPlugin } from './src/lib/ai-chat-plugin'

export default defineConfig({
  server: { strictPort: true },
  fmt: {
    singleQuote: true,
    semi: false,
    arrowParens: 'avoid',
    printWidth: 120,
    trailingComma: 'es5',
  },
  check: { fmt: false },
  resolve: { tsconfigPaths: true },
  lint: {
    jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
    rules: { 'vite-plus/prefer-vite-plus-imports': 'error' },
    options: { typeAware: false, typeCheck: false },
  },
  plugins: lazyPlugins(() => [tailwindcss(), mapDataHotReload(), editorBridgePlugin(), aiChatPlugin(), tanstackStart(), viteReact()]),
})

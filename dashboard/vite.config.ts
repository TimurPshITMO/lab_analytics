import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Алиас @ → src: дублирует "paths" из tsconfig.app.json.
// Vite не читает tsconfig paths автоматически, поэтому для рантайма
// алиас нужно указать явно (vite.dev/config/shared-options.html#resolve-alias).
const srcDir = fileURLToPath(new URL('./src', import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': srcDir,
    },
  },
})

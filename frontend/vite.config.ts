import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          // The libraries every screen needs go together into one vendor
          // chunk, whose hash only changes with them: an app release does
          // not make browsers fetch it again.
          groups: [
            {
              name: 'vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|@tanstack|i18next|react-i18next|html-parse-stringify|void-elements|sonner)[\\/]/,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Same-origin in dev: the browser only talks to Vite, so no CORS is needed.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})

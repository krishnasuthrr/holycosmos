import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/apod': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
    allowedHosts: [ "relative-alphabetical-stick-lodge.trycloudflare.com" ]
  }
})
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // En développement, le front appelle /api/... et Vite redirige vers Express.
    // => pas de souci de CORS et une seule URL à changer en production (VITE_API_URL).
    proxy: {
      '/api': {
        target: 'http://abdalla.alwaysdata.net/',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})

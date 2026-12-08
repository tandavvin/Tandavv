import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(),tailwindcss(),],
  envPrefix: ['VITE_', 'API_BASE_URL'],
  server: {
    port: 5173,
    host: true,
    allowedHosts: ["myshop.tandavv.in"],
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
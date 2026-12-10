import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'API_BASE_URL']);
  const apiTarget =
    env.VITE_API_BASE_URL ||
    env.API_BASE_URL ||
    'https://tandavv.onrender.com';

  return {
    plugins: [react(), tailwindcss()],
    envPrefix: ['VITE_', 'API_BASE_URL'],
    server: {
      port: 5173,
      host: true,
      allowedHosts: ["myshop.tandavv.in"],
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});

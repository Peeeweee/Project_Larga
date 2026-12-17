import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/Project_Larga/' : '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    host: true,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-viem', test: /node_modules[\\/]viem/ },
            { name: 'vendor-charts', test: /node_modules[\\/]recharts/ },
            { name: 'vendor-map', test: /node_modules[\\/]leaflet/ },
            { name: 'vendor-ocr', test: /node_modules[\\/](tesseract\.js|zxing-wasm|bcbp)/ },
            { name: 'vendor-supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'vendor-icons', test: /node_modules[\\/](jiggicons|lucide-react)/ },
          ],
        },
      },
    },
  },
});

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Admin panel berjalan di port 5174 agar tidak bentrok dengan frontend (5173).
// base './' supaya hasil build bisa ditaruh di sub-folder hosting.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { port: 5174, strictPort: true },
  preview: { port: 4174 },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Khi dev, /api đi thẳng sang container PHP (docker compose up).
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
})

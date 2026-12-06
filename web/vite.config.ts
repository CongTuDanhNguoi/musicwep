import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Khi dev, /api đi sang máy chủ Node (npm start ở thư mục gốc, cổng 3000).
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:3000' } },
})

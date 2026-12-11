import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In development, /api calls go to the Express server on port 3000.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
})

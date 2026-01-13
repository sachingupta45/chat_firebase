import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3800,
    host: '0.0.0.0', // Changed from true to explicitly bind to all interfaces
    strictPort: true,
  },
})

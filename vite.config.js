import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.js'],
    // Increase timeout for property-based tests which can be slow under concurrent load
    testTimeout: 30000,
    // Run test files sequentially to avoid worker crashes from heavy PBT load
    sequence: {
      concurrent: false,
    },
  },
})

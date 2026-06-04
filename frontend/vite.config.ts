import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['react-simple-maps'],
    // Force Vite to evaluate modules on file updates
    exclude: ['@vitejs/plugin-react']
  },
  css: {
    modules: {
      // Prevents module name caching clashes in development
      generateScopedName: '[name]__[local]___[hash:base64:5]',
    }
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    watch: {
      usePolling: true,
      interval: 100
    },
    hmr: {
      clientPort: 5173, // Forces the browser websocket to look exactly at localhost:5173
    }
  }
})

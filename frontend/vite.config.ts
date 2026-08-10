import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), svgr()],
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
      host: 'footreco.local',
      clientPort: 80
    },
    allowedHosts: [
      'footreco.local'
    ]
  }
})

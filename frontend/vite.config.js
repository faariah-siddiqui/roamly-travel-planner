
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'react-vendor'
            }

            if (id.includes('framer-motion')) {
              return 'animation-vendor'
            }

            if (id.includes('lucide-react')) {
              return 'icons-vendor'
            }

            if (id.includes('jspdf') || id.includes('html2canvas')) {
              return 'pdf-vendor'
            }
          }
        }
      }
    }
  }
})

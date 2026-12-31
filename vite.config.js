import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react()
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom)[\\/]/ },
            { name: 'vendor-charts', test: /node_modules[\\/]recharts[\\/]/ },
            { name: 'vendor-utils', test: /node_modules[\\/](date-fns|axios|papaparse|lucide-react)[\\/]/ },
          ],
        },
      },
    },
  },
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// The client calls the API directly at VITE_API_URL; the server's CORS
// settings allow it.
export default defineConfig({
  plugins: [react()],
})

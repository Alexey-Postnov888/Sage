import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const isDocker = fs.existsSync('/.dockerenv')

const targets = {
  content: isDocker ? 'http://content-service:8080' : 'http://localhost:8087',
  voice: isDocker ? 'http://voice-service:8000' : 'http://localhost:8086',
  summary: isDocker ? 'http://summary-service:8080' : 'http://localhost:8084',
  ocr: isDocker ? 'http://ocr-service:8080' : 'http://localhost:8089',
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    watch: { usePolling: true },
    proxy: {
      '/api/notes': {
        target: targets.content,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/api/project': {
        target: targets.content,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/api/files': {
        target: targets.content,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/api/workspace': {
        target: targets.content,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/api/voice': {
        target: targets.voice,
        changeOrigin: true,
      },
      '/api/summarize': {
        target: targets.summary,
        changeOrigin: true,
      },
      '/api/ocr': {
        target: targets.ocr,
        changeOrigin: true,
      },
    },
  },
})
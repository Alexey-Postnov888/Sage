import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const isDocker = fs.existsSync('/.dockerenv')

const targets = {
  content: isDocker ? 'http://content-service:8080' : 'http://localhost:8087',
  command: isDocker ? 'http://command-service:8080' : 'http://localhost:8088', // <-- сверь порты с docker-compose.yml
  voice: isDocker ? 'http://voice-service:8000' : 'http://localhost:8086',
  summary: isDocker ? 'http://summary-service:8080' : 'http://localhost:8084',
  ocr: isDocker ? 'http://ocr-service:8080' : 'http://localhost:8089',
  registry: isDocker ? 'http://registry-service:8080' : 'http://localhost:8085',
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    watch: { usePolling: true },
    proxy: {
      // Command Service (v1)
      '/api/v1/commands': {
        target: targets.command,
        changeOrigin: true,
      },
      '/api/v1/executions': {
        target: targets.command,
        changeOrigin: true,
      },

      '/api/v1/plugins': {
        target: targets.registry,
        changeOrigin: true,
      },
      '/api/v1/capabilities': {
        target: targets.registry,
        changeOrigin: true,
      },

      // Content Service (v1 — без rewrite, контроллеры уже на /api/v1/...)
      '/api/v1/workspaces': {
        target: targets.content,
        changeOrigin: true,
      },
      '/api/v1/projects': {
        target: targets.content,
        changeOrigin: true,
      },
      '/api/v1/folders': {
        target: targets.content,
        changeOrigin: true,
      },
      '/api/v1/notes': {
        target: targets.content,
        changeOrigin: true,
      },
      '/api/v1/files': {
        target: targets.content,
        changeOrigin: true,
      },

      // Legacy Content Service routes (уберём после перевода UI на v1)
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

      // AI & Media services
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
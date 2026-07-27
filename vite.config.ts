import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vite'

export default defineConfig({
  base: process.env.ONEWORKS_ICON_BASE ?? '/',
  root: fileURLToPath(new URL('.', import.meta.url)),
  resolve: {
    conditions: ['browser', '__oneworks__', 'module', 'import', 'development']
  },
  server: {
    host: '127.0.0.1'
  },
  build: {
    emptyOutDir: true,
    outDir: 'site-dist',
    target: 'es2022'
  }
})

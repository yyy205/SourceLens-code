import { defineConfig } from 'vite'

export default defineConfig({
  esbuild: { charset: 'ascii' },
  build: {
    target: 'chrome116',
    lib: {
      entry: 'src/content.ts',
      formats: ['iife'],
      name: 'SourceLens',
      fileName: () => 'content.js',
    },
  },
})


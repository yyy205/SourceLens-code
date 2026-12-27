import { defineConfig, type UserConfig } from 'vite'
import { bundledLanguagesInfo } from 'shiki/langs'

export default defineConfig(async (): Promise<UserConfig> => {
  // Shiki exports each language with its transitive TextMate dependencies.
  const grammars = new Map<string, string>()
  const registry = []
  for (const { id, name, aliases, import: load } of bundledLanguagesInfo) {
    const files = new Set<string>()
    for (const grammar of (await load()).default) {
      files.add(grammar.name)
      if (!grammars.has(grammar.name)) grammars.set(grammar.name, JSON.stringify(grammar))
    }
    registry.push({ id, name, aliases: aliases ?? [], files: [...files] })
  }
  return {
    define: { __LANGUAGES__: JSON.stringify(registry) },
    plugins: [{
      name: 'sourcelens-grammars',
      generateBundle() {
        for (const [id, source] of grammars) {
          this.emitFile({ type: 'asset', fileName: 'languages/' + id + '.json', source })
        }
      },
    }],
    esbuild: { charset: 'ascii' },
    build: {
      target: 'chrome116',
      reportCompressedSize: false,
      lib: {
        entry: 'src/content.ts',
        formats: ['iife'],
        name: 'SourceLens',
        fileName: () => 'content.js',
      },
    },
  }
})

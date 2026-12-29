import { defineConfig, type UserConfig } from 'vite'
import { bundledLanguagesInfo } from 'shiki/langs'
import reviewed from './scripts/reviewed-grammars.json'

const approved = new Map(Object.entries(reviewed))

// Only these audited embeddings are optional. Never discard a new dependency silently.
const withoutGLSL = new Set(['cpp', 'cpp-macro', 'elm', 'nim', 'es-tag-glsl'])
async function serialize(grammar: { name: string }) {
  const raw = JSON.stringify(grammar)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  if (approved.get(grammar.name) !== hash) throw new Error('Grammar review required: ' + grammar.name)

  const omit = withoutGLSL.has(grammar.name) ? 'glsl'
    : grammar.name === 'latex' ? 'gnuplot'
    : grammar.name === 'elixir' ? 'elixir-heex' : undefined
  if (!omit) return raw
  return JSON.stringify(grammar, (key, value) => {
    if (!Array.isArray(value)) return value
    if (key === 'embeddedLangs' || key === 'embeddedLangsLazy') return value.filter(id => id !== omit)
    if (key === 'patterns') return value.filter(rule => rule.include !== 'source.' + omit)
    return value
  })
}

export default defineConfig(async (): Promise<UserConfig> => {
  // Shiki exports each language with its transitive TextMate dependencies.
  const grammars = new Map<string, string>()
  const registry = []
  for (const { id, name, aliases, import: load } of bundledLanguagesInfo) {
    if (!approved.has(id)) continue
    const group = new Map((await load()).default.map(grammar => [grammar.name, grammar]))
    // Recompute reachability after pruning, keeping Shiki's dependency-first load order.
    const needed = new Set<string>([id])
    for (const key of needed) {
      const grammar = group.get(key)
      if (!grammar) throw new Error(id + ' is missing a dependency: ' + key)
      if (!grammars.has(key)) grammars.set(key, await serialize(grammar))
      for (const dependency of grammar.embeddedLangs ?? []) {
        if (dependency === 'glsl' && withoutGLSL.has(key)) continue
        needed.add(dependency)
      }
    }
    const files = [...group.keys()].filter(key => needed.has(key))
    registry.push({ id, name, aliases: aliases ?? [], files })
  }
  if (grammars.size !== approved.size) throw new Error('Reviewed grammar inventory changed')
  return {
    define: { __LANGUAGES__: JSON.stringify(registry) },
    plugins: [{
      name: 'sourcelens-grammars',
      generateBundle() {
        for (const path of this.getModuleIds()) {
          if (/\/(?:@shikijs\/langs|shiki\/dist\/langs)[/.]/.test(path)) {
            this.error('Grammar modules must not enter the reader bundle: ' + path)
          }
        }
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

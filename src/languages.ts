import type { LanguageRegistration } from 'shiki/core'

interface Language {
  id: string
  name: string
  aliases: string[]
  files: string[]
}
declare const __LANGUAGES__: Language[]
declare const chrome: { runtime: { getURL(path: string): string } }

export const languages = new Map(__LANGUAGES__.map(lang => [lang.id, lang]))
const extensions = new Map<string, string>()
for (const { id, aliases } of languages.values()) {
  for (const key of [id, ...aliases]) extensions.set(key.toLowerCase(), id)
}

// Common suffixes missing from the language aliases, including compound names.
const extra: Record<string, string> = {
  'd.ts': 'typescript', 'd.cts': 'typescript', 'd.mts': 'typescript',
  'blade.php': 'blade', 'html.erb': 'erb',
  h: 'c', cc: 'cpp', cxx: 'cpp', hpp: 'cpp', hh: 'cpp', hxx: 'cpp',
  pyw: 'python', pyi: 'python', php3: 'php', php5: 'php', phtml: 'php',
  rbw: 'ruby', rake: 'ruby', gemspec: 'ruby', fsx: 'fsharp', fsi: 'fsharp',
  psd1: 'powershell', psm1: 'powershell', bashrc: 'shellscript', zshrc: 'shellscript',
  env: 'dotenv', cfg: 'ini', jsonlines: 'jsonl', ndjson: 'jsonl',
  mdwn: 'markdown', mkd: 'markdown', mk: 'make', graphqls: 'graphql',
  tex: 'latex', sty: 'latex', ex: 'elixir', exs: 'elixir', ml: 'ocaml', mli: 'ocaml',
  pl: 'perl', pm: 'perl', pas: 'pascal', pp: 'puppet',
  sol: 'solidity', vhd: 'vhdl', hx: 'haxe',
  tfstate: 'json', gradle: 'groovy', vsh: 'glsl', frag: 'glsl', vert: 'glsl',
  'nginx.conf': 'nginx',
}
for (const [ext, id] of Object.entries(extra)) extensions.set(ext, id)

const special = new Map(Object.entries({
  dockerfile: 'docker', containerfile: 'docker', makefile: 'make', gnumakefile: 'make',
  gemfile: 'ruby', rakefile: 'ruby', vagrantfile: 'ruby', justfile: 'just',
  'nginx.conf': 'nginx', 'cmakelists.txt': 'cmake', 'tsconfig.json': 'jsonc',
  'jsconfig.json': 'jsonc', '.npmrc': 'ini', '.gitconfig': 'ini', '.editorconfig': 'ini',
  '.bash_profile': 'shellscript', '.profile': 'shellscript', codeowners: 'codeowners',
}))

export function identify(filename: string) {
  const name = filename.toLowerCase()
  if (special.has(name)) return special.get(name)!
  if (/^(dockerfile|containerfile)\./.test(name)) return 'docker'
  if (name.startsWith('.env.')) return 'dotenv'
  const parts = name.split('.')
  for (let i = 1; i < parts.length; i++) {
    const match = extensions.get(parts.slice(i).join('.'))
    if (match) return match
  }
  return 'text'
}

export function eligible(filename: string, source: string, detected: string) {
  const mime = document.contentType
  const text = /^text\/(?!html|xml|rtf)/.test(mime)
  const application = /^application\/(?:javascript|x-javascript|typescript|(?:[\w.-]+\+)?json|graphql|yaml|toml|sql|x-sh)$/.test(mime)
  if (!text && !application) return false
  if (/[\x00-\x08\x0e-\x1f]/.test(source)) return false
  if (/\.(?:html?|xhtml|svgz?|xml|xsl|pdf|png|jpe?g|webp|gif|bmp|ico|avif|mp[34]|wav|ogg|webm|mov|avi|bin|exe|wasm|dll|zip|gz|rar|7z|woff2?|ttf)$/i.test(filename)) return false
  // Keep ordinary notes and extensionless non-source documents untouched.
  if (detected !== 'text') return true
  return mime === 'text/plain' && /\.(?!txt$|rtf$)[a-z][\w+-]{0,19}$/i.test(filename)
}

export function searchLanguages(query: string) {
  const key = query.trim().toLowerCase().replace(/^\./, '')
  const exact = extensions.get(key) ?? special.get(key)
  const matches = new Set<string>()
  if (exact) matches.add(exact)
  for (const [suffix, id] of [...extensions, ...special]) {
    if (suffix.includes(key)) matches.add(id)
  }
  return [...languages.values()].filter(lang =>
    matches.has(lang.id) || lang.name.toLowerCase().includes(key)
  ).sort((a, b) => Number(b.id === exact) - Number(a.id === exact) || a.name.localeCompare(b.name))
}

const cache = new Map<string, Promise<LanguageRegistration>>()
function fetchGrammar(id: string) {
  let pending = cache.get(id)
  if (!pending) {
    pending = fetch(chrome.runtime.getURL('languages/' + id + '.json'))
      .then(response => {
        if (!response.ok) throw new Error('Missing grammar: ' + id)
        return response.json() as Promise<LanguageRegistration>
      }).catch(error => {
        cache.delete(id)
        throw error
      })
    cache.set(id, pending)
  }
  return pending
}

export async function grammarsFor(id: string, source: string) {
  const files = new Set(languages.get(id)!.files)
  // Optional embeddings are not included in Shiki's static dependency graph.
  const patterns = new Map([
    ['vue', /<(?:style|script|template)\b[^>]*?\blang\s*=\s*["']?([\w+-]+)/gi],
    ['svelte', /<(?:style|script)\b[^>]*?\blang\s*=\s*["']?([\w+-]+)/gi],
    ['astro', /<(?:style|script)\b[^>]*?\blang\s*=\s*["']?([\w+-]+)/gi],
    ['markdown', /^ {0,3}(?:```+|~~~+)\s*([\w+-]+)/gm],
    ['mdx', /^ {0,3}(?:```+|~~~+)\s*([\w+-]+)/gm],
  ])
  const pattern = patterns.get(id)
  if (pattern) {
    for (const match of source.matchAll(pattern)) {
      const embedded = languages.get(extensions.get(match[1].toLowerCase()) ?? '')
      for (const file of embedded?.files ?? []) files.add(file)
    }
  }
  return Promise.all([...files].map(fetchGrammar))
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { bundledLanguagesInfo } from 'shiki/langs'
import { loadConfigFromFile } from 'vite'

const read = path => readFileSync(path, 'utf8')

test('the extension carries the project license and third-party notices', () => {
  const index = read('THIRD_PARTY_NOTICES.md')
  const files = [...index.matchAll(/\((notices\/[\w-]+\.txt)\)/g)].map(m => m[1])
  assert.equal(files.length, 3)
  for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md', ...files]) {
    assert.equal(read('dist/' + file), read(file))
  }
  const pkg = JSON.parse(read('package.json'))
  const lock = JSON.parse(read('package-lock.json')).packages
  assert.equal(pkg.license, 'MIT')
  assert.equal(lock[''].license, pkg.license)
  assert.ok(index.includes('Shiki ' + lock['node_modules/shiki'].version))
})

test('the notice indexes cover each emitted grammar and active theme', () => {
  const grammars = read('dist/notices/grammars.txt')
  const themes = read('dist/notices/themes.txt')
  const listed = [...grammars.matchAll(/^([^\s]+\.json)  https:\/\//gm)].map(m => m[1])
  assert.deepEqual(listed.sort(), readdirSync('dist/languages').sort())
  const grants = new Set()
  // The conversion log also names files, but does not establish a license.
  const terms = grammars.slice(grammars.indexOf('Additional upstream notices and terms'))
  for (const line of terms.split('\n')) {
    if (line.startsWith('Files:') || line.includes('.json | ')) {
      for (const match of line.matchAll(/([\w.+-]+)\.json/g)) grants.add(match[0])
    }
  }
  for (const file of listed) assert.ok(grants.has(file), 'Missing terms for ' + file)
  const imports = [...read('src/themes.ts').matchAll(/shiki\/themes\/(.+?)\.mjs/g)].map(m => m[1])
  assert.ok(imports.length)
  for (const name of imports) assert.ok(themes.includes(name + '.json  https://'), name)
})

test('reviewed inputs, build registry and emitted dependencies agree', async () => {
  const reviewed = JSON.parse(read('scripts/reviewed-grammars.json'))
  const excluded = new Set([
    'ada', 'ahk2', 'bird2', 'dax', 'dream-maker', 'glsl', 'gnuplot', 'hcl', 'hurl',
    'nginx', 'org', 'racket', 'rel', 'rhai', 'tcl', 'terraform', 'v',
  ])
  const inputs = new Map()
  for (const lang of bundledLanguagesInfo) {
    for (const grammar of (await lang.import()).default) inputs.set(grammar.name, grammar)
  }
  const shipped = new Map(readdirSync('dist/languages').map(file => {
    const grammar = JSON.parse(read('dist/languages/' + file))
    assert.equal(file, grammar.name + '.json')
    return [grammar.name, grammar]
  }))
  assert.deepEqual(new Set(shipped.keys()), new Set(Object.keys(reviewed)))
  assert.deepEqual(new Set([...inputs.keys()].filter(id => !shipped.has(id))), excluded)
  const bundle = read('dist/content.js')
  const scopes = new Set([...excluded].map(id => inputs.get(id).scopeName))
  for (const scope of scopes) assert.ok(!bundle.includes(scope), 'Inlined ' + scope)
  for (const [id, grammar] of shipped) {
    assert.equal(createHash('sha256').update(JSON.stringify(inputs.get(id))).digest('hex'), reviewed[id], id)
    for (const dep of [...(grammar.embeddedLangs ?? []), ...(grammar.embeddedLangsLazy ?? [])]) {
      assert.ok(shipped.has(dep), id + ' requires ' + dep)
    }
    for (const [, scope] of JSON.stringify(grammar).matchAll(/"include":"([^"#]+)/g)) {
      assert.ok(!scopes.has(scope), id + ' still refers to ' + scope)
    }
  }
  const { config } = await loadConfigFromFile({ command: 'build', mode: 'production' })
  const registry = JSON.parse(config.define.__LANGUAGES__)
  const expected = bundledLanguagesInfo.filter(lang => !excluded.has(lang.id)).map(lang => lang.id)
  assert.deepEqual(registry.map(lang => lang.id), expected)
  const reached = new Set()
  for (const { id, files } of registry) {
    const closure = new Set([id])
    for (const name of closure) {
      reached.add(name)
      for (const child of shipped.get(name).embeddedLangs ?? []) closure.add(child)
    }
    assert.deepEqual(new Set(files), closure, id)
    assert.equal(files.length, closure.size)
  }
  assert.deepEqual(reached, new Set(shipped.keys()))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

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
  const imports = [...read('src/themes.ts').matchAll(/shiki\/themes\/(.+?)\.mjs/g)].map(m => m[1])
  assert.ok(imports.length)
  for (const name of imports) assert.ok(themes.includes(name + '.json  https://'), name)
})

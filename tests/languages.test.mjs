import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { bundledLanguagesInfo } from 'shiki/langs'
import { readdirSync } from 'node:fs'

const cases = [
  ['Sample.vue', 'vue', '<template><b>{{ value }}</b></template>\n<style lang="less">.a {color:red}</style>'],
  ['view.jsx', 'jsx', 'const x = <div>Hello</div>'],
  ['view.tsx', 'tsx', 'const x: JSX.Element = <div>Hello</div>'],
  ['view.svelte', 'svelte', '<script>let x = 1</script>\n<p>{x}</p>'],
  ['view.astro', 'astro', '---\nconst x = 1\n---\n<h1>{x}</h1>'],
  ...['js', 'mjs', 'cjs', 'CJS'].map(ext => ['中文 #1.' + ext, 'javascript', 'module.exports = require("abc")']),
  ...['ts', 'mts', 'cts', 'd.ts'].map(ext => ['index.' + ext, 'typescript', 'declare const x: number;']),
  ...['css', 'less', 'scss'].map(ext => ['style.' + ext, ext, '.test { color: red; }']),
  ['style.sass', 'sass', '.a\n  color: red'],
  ['style.styl', 'stylus', '.a\n  color red'],
  ['Demo.java', 'java', 'public class Demo { int n = 1; }'],
  ['demo.py', 'python', 'def f(): return 42'],
  ['demo.go', 'go', 'package main\nfunc main() { println("test") }'],
  ['demo.rs', 'rust', 'fn main() { let x = 1; }'],
  ['demo.php', 'php', '<?php echo "hello"; ?>'],
  ['demo.rb', 'ruby', 'def hello\n  puts "hello"\nend'],
  ['demo.c', 'c', 'int main() { return 0; }'],
  ['demo.cpp', 'cpp', 'int main() { return 0; }'],
  ['demo.cs', 'csharp', 'public class Foo { int n = 1; }'],
  ['demo.swift', 'swift', 'let name = "hello"'],
  ['demo.kt', 'kotlin', 'fun main() { println("Hi") }'],
  ['demo.dart', 'dart', 'void main() { print("hi"); }'],
  ['demo.json', 'json', '{"name":true}'],
  ['demo.jsonc', 'jsonc', '{"name":true} // ok'],
  ['demo.YML', 'yaml', 'name: "hello"\ncount: 42'],
  ['demo.toml', 'toml', 'name = "demo"'],
  ['demo.ini', 'ini', '[demo]\nname=value'],
  ['demo.sql', 'sql', 'SELECT name FROM users WHERE id = 1;'],
  ['demo.gql', 'graphql', 'query Example { user { id } }'],
  ['demo.sh', 'shellscript', 'echo "hello"'],
  ['demo.ps1', 'powershell', 'Write-Host "Hello"'],
  ['Dockerfile', 'docker', 'FROM node:22\nRUN echo "hello"'],
  ['demo.elm', 'elm', 'module Main exposing (..)\nvalue = 42'],
  ['demo.nim', 'nim', 'let value = 42'],
  ['demo.md', 'markdown', '# Hello\n\n**world**\n```js\nconst x = 1\n```'],
  ['demo.mdx', 'mdx', '# Hello\n\n<Component />'],
  ['demo.tex', 'latex', '\\section{Title}\n$x = 1$'],
]

test('language compatibility', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'sl-languages-'))
  const dist = resolve('dist')
  const browser = await chromium.launchPersistentContext('', {
    channel: 'chromium', args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
  })
  t.after(async () => {
    await browser.close()
    await rm(dir, { recursive: true, force: true })
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(3000)
  const session = await browser.newCDPSession(page)
  await session.send('Network.enable')
  const requests = []
  session.on('Network.requestWillBeSent', ({ request }) => {
    if (request.url.startsWith('chrome-extension://') && request.url.includes('/languages/')) {
      requests.push(request.url.split('/').pop())
    }
  })
  const label = page.locator('.sl-lang')
  const pre = page.locator('#sourcelens pre')
  async function open(filename, source) {
    const path = join(dir, filename)
    await writeFile(path, source)
    requests.length = 0
    await page.goto(pathToFileURL(path).href)
  }
  const verified = new Set()
  for (const [filename, id, source] of cases) {
    await t.test(filename, async () => {
      await open(filename, source)
      await label.waitFor()
      assert.equal(await label.textContent(), bundledLanguagesInfo.find(lang => lang.id === id).name)
      assert.equal(await page.locator('.sl-file').textContent(), filename)
      assert.equal(await pre.textContent(), source)
      const colors = await pre.locator('.sl-code span').evaluateAll(nodes =>
        new Set(nodes.map(n => getComputedStyle(n).color)).size)
      assert.ok(colors >= 2, id + ' colors: ' + colors)
      assert.equal(new Set(requests).size, requests.length)
      assert.ok(requests.includes(id + '.json'))
      if (id === 'javascript') assert.deepEqual(requests, ['javascript.json'])
      if (id === 'vue') assert.ok(requests.includes('less.json'))
      if (id === 'markdown') assert.ok(requests.includes('javascript.json'))
      if (id === 'cpp') assert.deepEqual(requests.sort(), ['cpp-macro.json', 'cpp.json', 'regexp.json'])
      verified.add(id)
    })
  }
  console.log('Verified distinct grammars:', verified.size)

  await t.test('excluded names and aliases use plain text and stay out of the picker', async () => {
    const source = 'server { listen 80; }'
    for (const file of ['nginx.conf', 'shader.glsl', 'shader.frag', 'main.tf']) {
      await open(file, source)
      assert.equal(await label.textContent(), 'Plain Text', file)
      assert.equal(await pre.textContent(), source)
      assert.deepEqual(requests, [])
    }
    await label.click()
    const files = new Set(readdirSync(join(dist, 'languages')))
    const names = bundledLanguagesInfo.filter(lang => files.has(lang.id + '.json')).map(lang => lang.name)
    const options = await page.locator('#sl-options [role=option]').allTextContents()
    assert.deepEqual(options.slice(2).sort(), names.sort())
    await page.getByRole('combobox').press('Escape')
  })

  await t.test('optional embeddings skip excluded grammars and keep supported blocks', async () => {
    const md = '# Code\n```glsl\nvoid main() {}\n```\n```js\nconst value = 1\n```'
    await open('mixed.md', md)
    assert.equal(await label.textContent(), 'Markdown')
    assert.equal(await pre.textContent(), md)
    assert.deepEqual(requests.sort(), ['javascript.json', 'markdown.json'])
    const html = '<style>p { color: red }</style>\n<script>const value = 42</script>'
    await open('markup.unknown', html)
    await label.click()
    await page.getByRole('option', { name: 'HTML', exact: true }).click()
    await label.and(page.getByText('HTML', { exact: true })).waitFor()
    assert.equal(await pre.textContent(), html)
    assert.deepEqual(requests.sort(), ['css.json', 'html.json', 'javascript.json'])
    for (const row of await pre.locator('.sl-code').all()) {
      const colors = await row.locator('span').evaluateAll(nodes => new Set(nodes.map(n => getComputedStyle(n).color)).size)
      assert.ok(colors >= 2)
    }
  })

  await t.test('unknown source, selection, keyboard and cache', async () => {
    const source = 'const x = 1;\n'.repeat(120)
    await open('demo.unknown', source)
    assert.equal(await label.textContent(), 'Plain Text')
    assert.deepEqual(requests, [])
    await page.getByRole('button', { name: '自动换行' }).click()
    await pre.evaluate(n => n.scrollTop = 360)
    const input = page.getByRole('combobox')
    await label.click()
    await input.fill('.cjs')
    await input.press('Enter')
    await page.getByText('JavaScript', { exact: true }).and(label).waitFor()
    assert.equal(await pre.evaluate(n => n.scrollTop), 360)
    assert.equal(await page.locator('.sl-wrap').count(), 1)
    assert.equal(await input.isVisible(), false)
    await label.click()
    assert.equal(await page.locator('#sl-options [aria-selected=true]').textContent(), 'JavaScript')
    await input.fill('python')
    await input.press('Escape')
    assert.equal(await label.textContent(), 'JavaScript')
    await label.click()
    await page.getByRole('option', { name: 'Plain Text', exact: true }).click()
    assert.equal(await label.textContent(), 'Plain Text')
    await label.click()
    await input.fill('javascript')
    await input.press('Enter')
    await label.and(page.getByText('JavaScript', { exact: true })).waitFor()
    assert.deepEqual(requests, ['javascript.json'])
    await label.click()
    await page.getByRole('option', { name: /自动识别/ }).click()
    assert.equal(await label.textContent(), 'Plain Text')
    assert.equal(await pre.textContent(), source)
  })

  await t.test('failed resource falls back and can be retried', async () => {
    const source = 'const x = 1;\n'
    await session.send('Network.setBlockedURLs', { urls: ['*/languages/javascript.json'] })
    await open('blocked.cjs', source)
    assert.equal(await label.textContent(), 'Plain Text')
    assert.equal(await pre.textContent(), source)
    await session.send('Network.setBlockedURLs', { urls: [] })
    await label.click()
    await page.getByRole('option', { name: /自动识别/ }).click()
    await label.and(page.getByText('JavaScript', { exact: true })).waitFor()
  })

  await t.test('unsupported JavaScript regex retains source and manual recovery', async () => {
    const source = 'const x = 1;\n# hello\n<div>ok</div>'
    await open('incompatible.verse', source)
    assert.equal(await label.textContent(), 'Plain Text')
    assert.deepEqual(requests, ['verse.json'])
    assert.equal(await pre.textContent(), source)
    assert.equal(await pre.locator('.sl-line').count(), 3)
    await label.click()
    const input = page.getByRole('combobox')
    await input.fill('python')
    await input.press('ArrowDown')
    await input.press('ArrowUp')
    await input.press('Enter')
    await label.and(page.getByText('Python', { exact: true })).waitFor()
    assert.equal(await pre.textContent(), source)
  })

  for (const ext of ['html', 'svg', 'xml', 'txt', 'bin']) {
    await t.test('ignore ' + ext, async () => {
      if (ext === 'bin') {
        const download = page.waitForEvent('download')
        await assert.rejects(open('notes.bin', '\0binary'), /Download is starting/)
        assert.equal((await download).suggestedFilename(), 'notes.bin')
        return
      }
      await open('notes.' + ext, '<pre>test</pre>')
      await page.waitForLoadState('load')
      assert.equal(await label.count(), 0)
      assert.deepEqual(requests, [])
    })
  }
})

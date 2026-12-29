// Run separately with node tests/performance.mjs [repetitions]. No timing gates in npm test.
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'vite'

const dir = await mkdtemp(join(tmpdir(), 'sl-benchmark-'))
const dist = join(dir, 'dist')
const repeats = Number(process.argv[2] || 3)
const cases = [
  ...[100, 2000, 10000, 10001, 50000].map(n =>
    [n + '.js', 'const value = fn(1, 2);\n'.repeat(n - 1) + '//end', 'value']),
  ['large.json', '[\n' + Array(5000).fill('  {"id":1234,"name":"sample","enabled":true}').join(',\n') + '\n]', 'sample'],
  ['min.js', ('a("' + 'x'.repeat(94) + '");').repeat(21000), 'a('],
  ['repeat.unknown', ('x'.repeat(100) + '\n').repeat(600), 'x'],
]

// Instrument only the temporary build. Neither production code nor dist is rewritten.
async function prepare() {
  await build({
    logLevel: 'error',
    build: { outDir: dist },
    plugins: [{
      name: 'measure-reader',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/src/structure.ts')) {
          return code.replace('export function analyze(', 'function runAnalysis(') +
            'export function analyze(...args) { const t = performance.now(); const value = runAnalysis(...args); document.documentElement.dataset.analysis = String(performance.now()-t); return value }'
        }
        if (id.endsWith('/src/content.ts')) {
          return code.replace('render().catch(', 'render().then(() => { document.documentElement.dataset.ready = "yes" }).catch(')
        }
      },
    }],
  })
}

async function run(file, source, term) {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', viewport: { width: 1080, height: 620 },
    args: ['--disable-extensions-except=' + dist, '--load-extension=' + dist],
  })
  let timer
  try {
    const page = await context.newPage()
    const work = async () => {
      await page.goto(pathToFileURL(file).href)
      await page.waitForSelector('html[data-ready]', { state: 'attached' })
      const result = await page.evaluate(async source => {
        const pre = document.querySelector('pre')
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        const ready = performance.now()
        if (pre.textContent !== source) throw Error('Source changed')
        const analysis = document.documentElement.dataset.analysis
        const walker = document.createTreeWalker(pre)
        let nodes = 0
        while (walker.nextNode()) nodes++
        const root = document.querySelector('#sourcelens')
        return {
          mode: root ? (root.dataset.mode || (analysis ? 'full' : 'no-analysis')) : 'native',
          fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
          ready, analysis: analysis ? Number(analysis) : null, nodes,
          elements: pre.querySelectorAll('*').length,
        }
      }, source)
      if (result.mode !== 'native') {
        Object.assign(result, await page.evaluate(async term => {
          document.querySelector('.sl-find').click()
          const input = document.querySelector('.sl-navigation:not([hidden]) input')
          input.value = term
          const start = performance.now()
          input.dispatchEvent(new Event('input', { bubbles: true }))
          while (!CSS.highlights.has('sl-current')) await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
          return { search: performance.now() - start, matches: CSS.highlights.get('sl-matches').size }
        }, term))
      }
      // Paint entries may be published after the two measurement frames.
      if (result.fcp === null) {
        result.fcp = await page.evaluate(() => new Promise(resolve => {
          const observer = new PerformanceObserver(list => {
            const fcp = list.getEntriesByName('first-contentful-paint')[0]
            if (fcp) { observer.disconnect(); resolve(fcp.startTime) }
          })
          observer.observe({ type: 'paint', buffered: true })
          setTimeout(() => { observer.disconnect(); resolve(null) }, 500)
        }))
      }
      return result
    }
    return await Promise.race([work(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('20s timeout')), 20000)
    })])
  } finally {
    clearTimeout(timer)
    await context.close()
  }
}

try {
  await prepare()
  for (const [name, source, term] of cases) {
    if (process.argv.length > 3 && !process.argv.slice(3).includes(name)) continue
    const file = join(dir, name)
    await writeFile(file, source)
    const lines = source.split('\n')
    const stats = { name, chars: source.length, lines: lines.length, longest: lines.reduce((n, l) => Math.max(n, l.length), 0) }
    const values = []
    for (let i = 0; i < repeats; i++) {
      try {
        values.push(await run(file, source, term))
      } catch (error) {
        stats.failure = error.message.slice(0, 120)
        process.exitCode = 1
        break // don't retry a possible hang
      }
    }
    for (const key of Object.keys(values[0] ?? {})) {
      const sorted = values.map(v => v[key]).filter(v => v != null).sort((a, b) => a - b)
      if (!sorted.length) { stats[key] = null; continue }
      const mid = Math.floor(sorted.length / 2)
      const value = sorted[mid]
      stats[key] = typeof value === 'number'
        ? Number(((value + sorted[Math.floor((sorted.length - 1) / 2)]) / 2).toFixed(1)) : value
    }
    console.log(JSON.stringify({ ...stats, runs: values.length }))
  }
} finally {
  await rm(dir, { recursive: true, force: true })
}

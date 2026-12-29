import { limits } from './budget'

export interface SearchResult {
  offsets: Uint32Array
  truncated: boolean
}

export interface Query {
  source: string
  term: string
  regex: boolean
  exact: boolean
  word: boolean
}

self.onmessage = ({ data }: MessageEvent<Query>) => {
  const { source, term, regex, exact, word } = data
  const pattern = regex ? term : term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const boundary = '[\\p{L}\\p{N}\\p{M}_$]'
  const expression = word ? '(?<!' + boundary + ')(?:' + pattern + ')(?!' + boundary + ')' : pattern
  try {
    const matcher = new RegExp(expression, exact ? 'gmu' : 'gimu')
    const buffer = new Uint32Array(Math.min(source.length, limits.matches) * 2)
    let used = 0
    let truncated = false
    // matchAll advances by a Unicode code point even for zero-width matches.
    for (const match of source.matchAll(matcher)) {
      if (!match[0].length) continue
      // Only one extra non-empty match is needed to distinguish N from N+.
      if (used === buffer.length) {
        truncated = true
        break
      }
      buffer[used++] = match.index
      buffer[used++] = match.index + match[0].length
    }
    const result: SearchResult = { offsets: buffer.subarray(0, used), truncated }
    self.postMessage(result, { transfer: [buffer.buffer] })
  } catch {
    self.postMessage(null)
  }
}

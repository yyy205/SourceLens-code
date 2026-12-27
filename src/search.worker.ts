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
    const offsets: number[] = []
    // matchAll advances by a Unicode code point even for zero-width matches.
    for (const match of source.matchAll(matcher)) {
      if (match[0].length) offsets.push(match.index, match.index + match[0].length)
    }
    self.postMessage(new Uint32Array(offsets))
  } catch {
    self.postMessage(null)
  }
}

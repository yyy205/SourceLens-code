// Count UTF-16 code units, matching Shiki offsets and DOM Range coordinates.
export const limits = {
  full: { chars: 40_000, lines: 1_500, longest: 2_048 },
  light: { chars: 80_000, lines: 12_000, longest: 8_192 },
  matches: 5_000,
} as const

export function renderMode(source: string) {
  const { full, light } = limits
  if (source.length > light.chars) return 'native'
  let lines = 0
  let longest = 0
  let start = 0
  // Avoid an unbounded split, especially on files containing many empty lines.
  while (start <= source.length) {
    const newline = source.indexOf('\n', start)
    longest = Math.max(longest, (newline < 0 ? source.length : newline) - start)
    if (++lines > light.lines || longest > light.longest) return 'native'
    if (newline < 0) break
    start = newline + 1
  }
  return source.length > full.chars || lines > full.lines || longest > full.longest
    ? 'light' : 'full'
}

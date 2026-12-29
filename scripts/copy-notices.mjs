import { copyFileSync, mkdirSync } from 'node:fs'

mkdirSync('dist/notices', { recursive: true })
for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md',
  'notices/runtime.txt', 'notices/grammars.txt', 'notices/themes.txt']) {
  copyFileSync(file, 'dist/' + file)
}

// Public copy of the class notes, made from the private ones (private repo rulingo-private).
//   node scripts/notes/publicize.mjs ~/Projects/rulingo-private/private/class-notes [clase-28 …]
//
// The private notes have classmates' real names, screenshots (book pages, Zoom) and the PDF. The public copy
// (content/class-notes/) replaces every name with the pseudonym from <dir>/names.json — {"Real": "Pseudonym"},
// one entry per spelling, Latin and Cyrillic — and drops images and the PDF. It refuses to write a note that
// still contains a real name.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [dir, ...only] = process.argv.slice(2)
if (!dir) throw new Error('usage: publicize.mjs <private class-notes dir> [ids…]')
const names = JSON.parse(readFileSync(join(dir, 'names.json'), 'utf8'))
const OUT = join(import.meta.dirname, '..', '..', 'content', 'class-notes')

// Longest names first, so «Абрахам» is replaced before «Абрам» could match inside it.
const order = Object.keys(names).sort((a, b) => b.length - a.length)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const word = (n) => new RegExp(`(?<![\\p{L}])${esc(n)}(?![\\p{L}])`, 'gu')
// Russian names decline (Абра́ма, Херардо stays): match the stem plus a case ending.
const stem = (n) => n.replace(/[аяоеь]$/u, '')
const ruWord = (n) => new RegExp(`(?<![\\p{L}])${esc(stem(n))}(а|я|у|ю|ом|ем|ой|ей|е|ы|и)?(?![\\p{L}])`, 'gu')
const isRu = (n) => /[а-яё]/i.test(n)

function rename(s) {
  for (const n of order) {
    const to = names[n]
    if (isRu(n)) s = s.replace(ruWord(n), (_, end = '') => stem(to) + (end || (to !== stem(to) ? to.slice(-1) : '')))
    else s = s.replace(word(n), to)
  }
  return s
}

function walk(v) {
  if (typeof v === 'string') return rename(v)
  if (Array.isArray(v)) return v.map(walk)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]))
  return v
}

for (const f of readdirSync(dir).filter((f) => /^clase-\d+\.json$/.test(f))) {
  const id = f.replace('.json', '')
  if (only.length && !only.includes(id)) continue
  const note = JSON.parse(readFileSync(join(dir, f), 'utf8'))
  delete note.pdf
  note.sections = note.sections?.map(({ image, captionEs, ...s }) => s)
  const pub = walk(note)
  const text = JSON.stringify(pub)
  const leaked = order.filter((n) => (isRu(n) ? ruWord(n) : word(n)).test(text))
  if (leaked.length) throw new Error(`${id}: real names left after renaming: ${leaked.join(', ')}`)
  writeFileSync(join(OUT, f), JSON.stringify(pub, null, 2) + '\n')
  console.log(`${id}: public copy written`)
}

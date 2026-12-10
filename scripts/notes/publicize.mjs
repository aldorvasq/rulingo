// Public copy of the class notes, made from the private ones (private repo rulingo-private).
//   node scripts/notes/publicize.mjs ~/Projects/rulingo-private/private/class-notes [clase-28 …]
//
// The private notes have classmates' real names, screenshots (book pages, Zoom) and the PDF. The public copy
// (content/class-notes/) keeps only the short summary (brief), replaces every name with the pseudonym from
// <dir>/names.json — {"Real": "Pseudonym"}, one entry per spelling, Latin and Cyrillic — and refuses to write a
// note that still contains a real name.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [dir, ...only] = process.argv.slice(2)
if (!dir) throw new Error('usage: publicize.mjs <private class-notes dir> [ids…]')
const names = JSON.parse(readFileSync(join(dir, 'names.json'), 'utf8'))
const OUT = process.env.OUT ?? join(import.meta.dirname, '..', '..', 'content', 'class-notes')

// Longest names first, so «Абрахам» is replaced before «Абрам» could match inside it. Only exact spellings are
// replaced (list declined forms — Абра́ма, Абра́му — as their own keys); the leak check below looks for the bare
// stem, so a form missing from names.json stops the script instead of slipping through.
const order = Object.keys(names).sort((a, b) => b.length - a.length)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const plain = (s) => s.normalize('NFD').replace(/\u0301/g, '').normalize('NFC')
const word = (n) => new RegExp(`(?<![\\p{L}\\u0301])${esc(n)}(?![\\p{L}\\u0301])`, 'gu')
const stem = (n) => plain(n).slice(0, Math.max(4, plain(n).length - 2)).toLowerCase()

const rename = (s) => order.reduce((acc, n) => acc.replace(word(n), names[n]), s)
// Ordinary Spanish words that contain a name's stem («nadie» has «nadi» from Nadia): left out of the leak check.
const NOT_NAMES = /(?<!\p{L})(nadie)(?!\p{L})/gu

function walk(v) {
  if (typeof v === 'string') return rename(v)
  if (Array.isArray(v)) return v.map(walk)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]))
  return v
}

for (const f of readdirSync(dir).filter((f) => /^clase-\d+\.json$/.test(f))) {
  const id = f.replace('.json', '')
  if (only.length && !only.includes(id)) continue
  const full = JSON.parse(readFileSync(join(dir, f), 'utf8'))
  // The public app shows only the short summary; explanations, examples, mistakes and PDFs stay private.
  const { id: _id, number, date, lessons, inferred, titleEs, brief } = full
  if (!brief) throw new Error(`${id}: no short summary (brief) yet`)
  const pub = walk({ id: full.id, number, date, lessons, ...(inferred ? { inferred } : {}), titleEs, brief })
  const text = plain(JSON.stringify(pub)).toLowerCase().replace(NOT_NAMES, '')
  const leaked = [...new Set(order.map(stem))].filter((st) => text.includes(st))
  if (leaked.length) throw new Error(`${id}: real names left after renaming: ${leaked.join(', ')}`)
  writeFileSync(join(OUT, f), JSON.stringify(pub, null, 2) + '\n')
  console.log(`${id}: public copy written`)
}

// Only bundled when RULINGO_PRIVATE=1 (vite.config.ts aliases `virtual:private` here). Reads the private/
// folder that exists only in the private repo.
import type { ClassNote } from '../content/types'
import type { BookIndex, PrivateContent } from './types'

const base = (p: string) => p.split('/').pop()!
const byName = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [base(k), v]))

const notes = import.meta.glob<ClassNote>('/private/class-notes/clase-*.json', { eager: true, import: 'default' })
const images = import.meta.glob<string>('/private/class-notes/img/*.{jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' })
const pdfs = import.meta.glob<string>('/private/class-notes/pdf/*.pdf', { eager: true, query: '?url', import: 'default' })
const pages = import.meta.glob<string>('/private/book/*/*.jpg', { eager: true, query: '?url', import: 'default' })
const index = import.meta.glob<{ books: (Omit<BookIndex['books'][number], 'pages'> & { pages: { pdf: number; book: number | null; file: string }[] })[] }>(
  '/private/book/index.json', { eager: true, import: 'default' })

const raw = Object.values(index)[0]
const book: BookIndex | null = raw
  ? { books: raw.books.map((b) => ({ ...b, pages: b.pages.map((p) => ({ pdf: p.pdf, book: p.book, url: pages[`/private/book/${b.id}/${p.file}`] ?? '' })) })) }
  : null

export const privateContent: PrivateContent = {
  enabled: true,
  notes: Object.values(notes),
  noteImages: byName(images),
  notePdfs: byName(pdfs),
  book,
}

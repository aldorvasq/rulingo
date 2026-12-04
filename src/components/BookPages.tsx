import { useState } from 'react'
import { privateContent } from 'virtual:private'
import { Icon } from './ui'

/** Private app only: the scanned textbook / workbook, opened at this lesson's first page. */
export function BookPages({ lessonId }: { lessonId: string }) {
  const books = privateContent.book?.books ?? []
  const [bookId, setBookId] = useState(books[0]?.id)
  const book = books.find((b) => b.id === bookId)
  const start = (id: string | undefined) => {
    const b = books.find((x) => x.id === id)
    const pdf = b?.lessonStart[lessonId]
    return Math.max(0, b?.pages.findIndex((p) => p.pdf === pdf) ?? 0)
  }
  const [i, setI] = useState(() => start(books[0]?.id))
  if (!book) return null
  const page = book.pages[i]
  const go = (n: number) => setI(Math.min(book.pages.length - 1, Math.max(0, n)))
  const jump = (v: string) => {
    const n = Number(v)
    const k = book.pages.findIndex((p) => p.book === n)
    if (k >= 0) setI(k)
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {books.map((b) => (
          <button key={b.id} onClick={() => { setBookId(b.id); setI(start(b.id)) }}
            className={`btn flex-1 !py-2 text-sm ${b.id === bookId ? 'btn-primary' : 'btn-ghost'}`}>{b.titleEs}</button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost !px-3 !py-2" onClick={() => go(i - 1)} aria-label="Página anterior"><Icon name="back" size={18} /></button>
        <div className="flex-1 text-center text-sm text-muted">
          {page.book ? <>Página <input key={page.book} defaultValue={page.book} inputMode="numeric" onKeyDown={(e) => e.key === 'Enter' && jump((e.target as HTMLInputElement).value)}
            onBlur={(e) => jump(e.target.value)} className="w-12 rounded border border-line bg-transparent text-center" /></> : 'Sin número de página'}
          <span className="ml-1 text-xs">({i + 1}/{book.pages.length})</span>
        </div>
        <button className="btn btn-ghost !px-3 !py-2" onClick={() => go(i + 1)} aria-label="Página siguiente"><Icon name="back" size={18} className="rotate-180" /></button>
      </div>
      <a href={page.url} target="_blank" rel="noreferrer"><img src={page.url} alt={`Página ${page.book ?? ''}`} className="w-full rounded-md border border-line bg-white" /></a>
      <button className="btn btn-ghost w-full !py-2 text-sm" onClick={() => setI(start(bookId))}>Volver al inicio de la lección</button>
    </div>
  )
}

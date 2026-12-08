import { lazy, Suspense, useState } from 'react'
import { classNotes, noteDate, notePdfs } from '../content/classNotes'
import { navigate } from '../lib/router'
import { Header, Icon, InlineMd } from '../components/ui'
import { ClassNoteView } from '../components/ClassNotes'

const PdfView = lazy(() => import('../components/PdfView'))

type View = { id: 'brief' | 'full' | 'text'; label: string; url?: string }

/** One class: it opens on its PDF inside the app (the one-page summary; in the private app also the long one),
 *  with the text version a tab away. */
export function ClassScreen({ number }: { number: number }) {
  const note = classNotes.find((n) => n.number === number)
  const [picked, setPicked] = useState<View['id'] | null>(null)
  const back = () => (history.length > 1 ? history.back() : navigate('/clases'))

  if (!note) {
    return (
      <div className="mx-auto max-w-xl">
        <Header title="Clase" back={back} />
        <p className="p-4 text-muted">No se encontró esta clase.</p>
      </div>
    )
  }

  const pdfs = notePdfs(note)
  const views: View[] = [
    ...(pdfs.brief ? [{ id: 'brief' as const, label: pdfs.full ? 'PDF breve' : 'PDF', url: pdfs.brief }] : []),
    ...(pdfs.full ? [{ id: 'full' as const, label: 'PDF completo', url: pdfs.full }] : []),
    { id: 'text', label: 'Texto' },
  ]
  const view = views.find((v) => v.id === picked) ?? views[0]
  const [y, m, d] = note.date.split('-')
  const fileName = `${view.id === 'full' ? 'Resumen' : 'Resumen breve'} Clase ${String(note.number).padStart(2, '0')} ${d}-${m}-${y}.pdf`

  return (
    <div className="flex h-dvh flex-col">
      <Header
        title={<>Clase {note.number} <span className="text-sm font-normal text-muted">· {noteDate(note.date)}</span></>}
        back={back}
        right={view.url && (
          <a href={view.url} download={fileName} className="-mr-1 p-1 text-muted" aria-label="Descargar el PDF"><Icon name="install" /></a>
        )}
      />
      {views.length > 1 && (
        <div className="border-b border-line bg-bg">
          <div className="mx-auto flex max-w-xl gap-5 px-4" role="tablist">
            {views.map((v) => (
              <button key={v.id} role="tab" aria-selected={v.id === view.id} onClick={() => setPicked(v.id)}
                className={`-mb-px border-b-2 py-2.5 text-sm font-bold ${v.id === view.id ? 'border-brand text-brand' : 'border-transparent text-muted'}`}>
                {v.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {view.url ? (
        <Suspense fallback={<p className="py-10 text-center text-muted">Cargando el PDF…</p>}>
          <PdfView key={view.url} url={view.url} />
        </Suspense>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="class-notes mx-auto max-w-xl px-4 pt-4 pb-28">
            <h2 className="mb-3 text-xl font-bold leading-snug"><InlineMd text={note.titleEs} /></h2>
            <ClassNoteView note={note} inPage />
          </div>
        </div>
      )}
    </div>
  )
}

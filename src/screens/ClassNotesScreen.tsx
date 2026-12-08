import { classNotes } from '../content/classNotes'
import { Header } from '../components/ui'
import { ClassNotesList } from '../components/ClassNotes'

/** The «Clases» tab: every class summary, newest first and grouped by month (also the classes taught from
 *  another book, which have no lesson here). */
export function ClassNotesScreen() {
  return (
    <div className="mx-auto max-w-xl pb-28">
      <Header title="Clases" />
      <div className="px-4 pt-4">
        <p className="mb-4 text-sm text-muted">Cada clase con su resumen en PDF: qué se hizo, con el minuto de la grabación donde empieza cada parte.</p>
        {classNotes.length ? <ClassNotesList notes={classNotes} asLinks /> : <p className="text-muted">Aún no hay resúmenes de clase.</p>}
      </div>
    </div>
  )
}

import { classNotes } from '../content/classNotes'
import { navigate } from '../lib/router'
import { Header } from '../components/ui'
import { ClassNotesList } from '../components/ClassNotes'

/** Every class summary, newest first (also the classes taught from another book, which have no lesson here). */
export function ClassNotesScreen() {
  return (
    <div className="mx-auto max-w-xl pb-28">
      <Header title="Resúmenes de clase" back={() => (history.length > 1 ? history.back() : navigate('/'))} />
      <div className="px-4 pt-4">
        <p className="mb-4 text-sm text-muted">Qué se hizo en cada clase, con el minuto de la grabación donde empieza cada parte.</p>
        <ClassNotesList notes={classNotes} />
      </div>
    </div>
  )
}

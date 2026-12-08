import type { ClassNote } from './types'
import { privateContent } from 'virtual:private'

const publicNotes = import.meta.glob<ClassNote>('/content/class-notes/clase-*.json', { eager: true, import: 'default' })

/** Class notes by date. In the private app its own copy of a note (same id) replaces the public one. */
export const classNotes: ClassNote[] = (() => {
  const byId = new Map<string, ClassNote>()
  const valid = (n: ClassNote) => !!(n?.id && n.date && Array.isArray(n.lessons))
  for (const n of Object.values(publicNotes).filter(valid)) byId.set(n.id, n)
  for (const n of privateContent.notes.filter(valid)) byId.set(n.id, n)
  return [...byId.values()].sort((a, b) => a.date.localeCompare(b.date))
})()

export const notesForLesson = (lessonId: string) => classNotes.filter((n) => n.lessons.includes(lessonId))

/** One-page PDFs rendered from the public copies (pseudonyms), content/class-notes/pdf/clase-NN.pdf. */
const publicPdfs = import.meta.glob<string>('/content/class-notes/pdf/*.pdf', { eager: true, query: '?url', import: 'default' })

/** A class's PDFs: the one-page summary and, in the private app, the long one. The private app's own one-page PDF
 *  (with real names) wins over the public one. */
export function notePdfs(n: ClassNote): { brief?: string; full?: string } {
  const [y, m, d] = n.date.split('-')
  const nn = String(n.number).padStart(2, '0')
  return {
    brief: privateContent.notePdfs[`Resumen breve Clase ${nn} ${d}-${m}-${y}.pdf`] ?? publicPdfs[`/content/class-notes/pdf/${n.id}.pdf`],
    full: n.pdf ? privateContent.notePdfs[n.pdf] : undefined,
  }
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const noteDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} de ${MONTHS[m - 1]} de ${y}`
}

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
/** «jueves 3» (inside a month heading). */
export const dayOfMonth = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d}`
}
/** «Diciembre de 2026» for a YYYY-MM key. */
export const monthTitle = (ym: string) => {
  const [y, m] = ym.split('-').map(Number)
  const name = MONTHS[m - 1]
  return `${name[0].toUpperCase()}${name.slice(1)} de ${y}`
}

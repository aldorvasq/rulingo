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

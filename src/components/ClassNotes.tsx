import { useLayoutEffect, useRef, useState } from 'react'
import type { ClassNote, ClassNoteSection } from '../content/types'
import { dayOfMonth, monthTitle, noteDate, notePdfs } from '../content/classNotes'
import { navigate } from '../lib/router'
import { privateContent } from 'virtual:private'
import { Icon, InlineMd, Markdown } from './ui'
import { Speak } from './Speak'

const hasCyrillic = (s: string) => /[а-яё]/i.test(s)

function Table({ t }: { t: NonNullable<ClassNoteSection['table']> }) {
  return (
    <div className="overflow-x-auto">
      {t.caption && <div className="mb-1 text-sm font-bold text-muted"><InlineMd text={t.caption} /></div>}
      <table className="w-full border-collapse text-[15px]">
        {t.headers && (
          <thead><tr>{t.headers.map((h, j) => <th key={j} className="border border-line bg-soft px-2 py-1.5 text-left font-bold"><InlineMd text={h} /></th>)}</tr></thead>
        )}
        <tbody>
          {t.rows.map((r, j) => (
            <tr key={j}>
              {r.map((cell, k) => (
                <td key={k} className={`border border-line px-2 py-1.5 ${hasCyrillic(cell) ? 'ru text-[17px]' : 'text-muted'}`}><InlineMd text={cell} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Russian on top, Spanish below (side by side squeezes the Russian on a phone). */
function Pairs({ items }: { items: { ru: string; es: string; noteEs?: string }[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((p, i) => (
        <li key={i} className="py-2">
          <div className="ru flex items-start gap-2 text-lg leading-snug"><span className="flex-1">{p.ru}</span><Speak text={p.ru} size="sm" /></div>
          <div className="text-sm text-muted">{p.es}</div>
          {p.noteEs && <div className="text-xs text-muted/80"><InlineMd text={p.noteEs} /></div>}
        </li>
      ))}
    </ul>
  )
}

/** One meaning per colour, as in the rest of the app: blue is what you learn (and every bolded word), brick is what
 *  you act on (homework, mistakes), ochre is loose ends and guesses, grey is about the recording itself. */
const TONE = { learn: 'var(--brand)', act: 'var(--brick)', loose: 'var(--gold)', meta: 'var(--muted)' } as const
type Tone = keyof typeof TONE

const H = ({ children, tone = 'meta' }: { children: string; tone?: Tone }) => (
  <h4 className="mt-5 mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide" style={{ color: TONE[tone] }}>
    <span className="h-3.5 w-1 shrink-0 rounded-sm" style={{ background: TONE[tone] }} />{children}
  </h4>
)

const Line = ({ label, text }: { label: string; text?: string }) =>
  text ? <p className="mt-3"><span className="font-bold">{label}:</span> <InlineMd text={text} /></p> : null

/** A closing field (homework, corrections…): coloured label over the text, with a bar of the same colour. */
const Callout = ({ label, text, tone }: { label: string; text?: string; tone: Tone }) =>
  text ? (
    <div className={`mt-3 border-l-[3px] pl-3 ${tone === 'meta' ? 'text-sm text-muted' : ''}`} style={{ borderColor: TONE[tone] }}>
      <div className="text-xs font-bold uppercase tracking-wide" style={{ color: TONE[tone] }}>{label}</div>
      <InlineMd text={text} />
    </div>
  ) : null

/** The short summary: what was done in class, in order, with where each part starts in the recording. */
export function ClassNoteBrief({ note }: { note: ClassNote }) {
  const b = note.brief
  if (!b) return null
  return (
    <div className="text-[15px] leading-relaxed">
      {note.inferred && (
        <p className="mb-3 rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-sm"><span className="font-bold text-gold">Resumen inferido:</span> esta clase no se grabó; se reconstruyó a partir de las clases de antes y después.</p>
      )}
      <p className="text-sm text-muted"><InlineMd text={b.lessonEs} />{b.materialEs && <> · <InlineMd text={b.materialEs} /></>}</p>
      <Line label="Continúa" text={b.continuesEs} />
      <H>Qué se hizo</H>
      <ol className="space-y-1.5">
        {b.activities.map((a, i) => (
          <li key={i} className="flex gap-3">
            <span className="w-11 shrink-0 pt-0.5 text-right text-xs tabular-nums text-muted">{a.time ?? '•'}</span>
            <span className="min-w-0 flex-1"><InlineMd text={a.textEs} /></span>
          </li>
        ))}
      </ol>
      {b.activities.some((a) => a.time) && <p className="mt-1 pl-14 text-xs text-muted">Minuto de la grabación donde empieza cada parte.</p>}
      {b.conceptsEs?.length ? (
        <>
          <H tone="learn">Conceptos nuevos</H>
          <ul className="list-disc space-y-1 pl-5 marker:text-brand">
            {b.conceptsEs.map((c, i) => <li key={i}><InlineMd text={c.textEs} />{c.sourceEs && <span className="text-sm italic text-muted"> — <InlineMd text={c.sourceEs} /></span>}</li>)}
          </ul>
        </>
      ) : null}
      <Callout label="Tarea" text={b.homeworkEs} tone="act" />
      <Callout label="Correcciones frecuentes" text={b.correctionsEs} tone="act" />
      <Callout label="Quedó pendiente" text={b.pendingEs} tone="loose" />
      <Callout label="Notas sobre la grabación" text={b.notesEs} tone="meta" />
    </div>
  )
}

/** The long version (private app): explanations, examples, mistakes. */
export function ClassNoteBody({ note }: { note: ClassNote }) {
  return (
    <div className="text-[15px]">
      {note.summaryEs && <Markdown text={note.summaryEs} />}
      {note.recordingNoteEs && <p className="mt-2 text-xs text-muted">{note.recordingNoteEs}</p>}

      {note.sections?.map((s, i) => (
        <section key={i}>
          <H tone="learn">{s.titleEs}</H>
          <div className="space-y-3">
            {s.markdown && <Markdown text={s.markdown} />}
            {s.table && <Table t={s.table} />}
            {s.examples?.length ? <Pairs items={s.examples} /> : null}
            {s.image && privateContent.noteImages[s.image] && (
              <figure>
                <img src={privateContent.noteImages[s.image]} alt={s.captionEs ?? ''} loading="lazy" className="w-full rounded-md border border-line" />
                {s.captionEs && <figcaption className="mt-1 text-xs text-muted">{s.captionEs}</figcaption>}
              </figure>
            )}
          </div>
        </section>
      ))}

      {note.vocab?.length ? (<><H tone="learn">Vocabulario nuevo</H><Pairs items={note.vocab} /></>) : null}
      {note.phrases?.length ? (<><H tone="learn">Frases y ejemplos de clase</H><Pairs items={note.phrases} /></>) : null}

      {note.mistakes?.length ? (
        <>
          <H tone="act">Errores comunes</H>
          <ul className="space-y-2.5">
            {note.mistakes.map((m, i) => (
              <li key={i} className="rounded-md border border-line p-3">
                <div className="ru text-lg leading-snug"><span className="text-brick line-through decoration-1">{m.said}</span></div>
                <div className="ru flex items-start gap-2 text-lg leading-snug"><span className="flex-1">✓ {m.correct}</span><Speak text={m.correct} size="sm" /></div>
                <div className="mt-1 text-sm text-muted"><InlineMd text={m.whyEs} />{m.who && <span className="italic"> — {m.who}</span>}</div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {note.exercisesEs?.length ? (
        <><H>Ejercicios trabajados</H><ul className="list-disc space-y-1 pl-5">{note.exercisesEs.map((e, i) => <li key={i}><InlineMd text={e} /></li>)}</ul></>
      ) : null}
      {note.homeworkEs && (<><H tone="act">Tarea</H><Markdown text={note.homeworkEs} /></>)}
      {note.reviewEs && (<><H tone="learn">Puntos a repasar</H><Markdown text={note.reviewEs} /></>)}
    </div>
  )
}

/** A class's summary. Outside its own page (inside a lesson) it ends with a button that opens the class's PDF. */
export function ClassNoteView({ note, inPage = false }: { note: ClassNote; inPage?: boolean }) {
  const [full, setFull] = useState(false)
  const pdfs = notePdfs(note)
  const hasFull = !!(note.sections?.length || note.mistakes?.length || note.vocab?.length)
  return (
    <>
      {note.brief ? <ClassNoteBrief note={note} /> : <ClassNoteBody note={note} />}
      {note.brief && hasFull && (
        <>
          <button className="btn btn-ghost mt-5 w-full" onClick={() => setFull(!full)}>{full ? 'Ocultar el resumen completo' : 'Ver el resumen completo'}</button>
          {full && <div className="mt-4 border-t border-line pt-2"><ClassNoteBody note={note} /></div>}
        </>
      )}
      {!inPage && (pdfs.brief || pdfs.full) && (
        <button className="btn btn-ghost mt-3 w-full" onClick={() => navigate(`/clases/${note.number}`)}>Abrir el PDF</button>
      )}
    </>
  )
}

/** Where the «Clases» list was scrolled when a class was opened, to come back to the same place. */
let listScrollY = 0

/** Class notes, newest first. Inside a lesson they open in place (the newest starts open). In the «Clases» tab
 *  (asLinks) they sit under month headings, show the weekday and lesson, and each opens its own page with the PDF. */
export function ClassNotesList({ notes, asLinks = false }: { notes: ClassNote[]; asLinks?: boolean }) {
  const byMonth = asLinks
  const sorted = [...notes].sort((a, b) => b.date.localeCompare(a.date))
  const [open, setOpen] = useState<string | null>(asLinks ? null : (sorted[0]?.id ?? null))
  const cards = useRef(new Map<string, HTMLElement>())

  useLayoutEffect(() => {
    if (asLinks && listScrollY) requestAnimationFrame(() => window.scrollTo(0, listScrollY))
  }, [asLinks])

  // Opening a class closes the one above it, which would pull the page up: bring the opened card to the top.
  const toggle = (id: string) => {
    if (asLinks) {
      listScrollY = window.scrollY
      navigate(`/clases/${sorted.find((n) => n.id === id)?.number}`)
      return
    }
    const next = open === id ? null : id
    setOpen(next)
    if (next) requestAnimationFrame(() => cards.current.get(next)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }

  const groups: { key: string; notes: ClassNote[] }[] = []
  for (const n of sorted) {
    const key = byMonth ? n.date.slice(0, 7) : ''
    if (groups.at(-1)?.key === key) groups.at(-1)!.notes.push(n)
    else groups.push({ key, notes: [n] })
  }

  return (
    <div className={`class-notes ${byMonth ? 'space-y-6' : 'space-y-3'}`}>
      {groups.map((g) => (
        <div key={g.key} className="space-y-3">
          {g.key && <h2 className="text-sm font-bold uppercase tracking-wide text-muted">{monthTitle(g.key)}</h2>}
          {g.notes.map((n) => (
            <section key={n.id} ref={(el) => { if (el) cards.current.set(n.id, el); else cards.current.delete(n.id) }}
              className={`card scroll-mt-20 overflow-hidden ${n.inferred ? 'border-dashed' : ''}`}>
              <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => toggle(n.id)} aria-expanded={asLinks ? undefined : open === n.id}>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-muted">
                    Clase {n.number} · {byMonth ? dayOfMonth(n.date) : noteDate(n.date)}
                    {byMonth && n.lessons.length > 0 && <> · <span className="text-brand">{n.lessons.length > 1 ? 'Lecciones' : 'Lección'} {n.lessons.join(' y ')}</span></>}
                    {n.inferred && <span className="ml-1.5 rounded-sm bg-gold/15 px-1.5 py-px text-gold">inferida</span>}
                  </div>
                  <div className="font-bold leading-snug"><InlineMd text={n.titleEs} /></div>
                </div>
                <Icon name="chevron" size={18} className={`shrink-0 text-muted transition-transform ${open === n.id ? 'rotate-90' : ''}`} />
              </button>
              {open === n.id && <div className="border-t border-line p-4"><ClassNoteView note={n} /></div>}
            </section>
          ))}
        </div>
      ))}
    </div>
  )
}

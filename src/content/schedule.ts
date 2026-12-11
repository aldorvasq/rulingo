// Class calendar and homework. Updated weekly — edit only the lists below.
// Times are written in the class's time zone (Mexico City) and shown in each user's local time.

export const CLASS_TZ = 'America/Mexico_City'

/** Recurring classes. weekday: 0 = domingo … 2 = martes, 4 = jueves. */
export const CLASSES = [
  { weekday: 2, time: '19:00', title: 'Clase de ruso' },
  { weekday: 4, time: '19:00', title: 'Clase de ruso' },
]

/** Last class of the course (Mexico City date, YYYY-MM-DD): nothing is scheduled after it. */
export const LAST_CLASS = '2026-12-15'

/** Classes that aren't ordinary ones: on that date the title replaces «Clase de ruso». */
export const SPECIAL_CLASSES: Record<string, string> = {
  '2026-12-15': 'Examen final · último día de clases',
}

export interface Homework {
  /** Due date in Mexico City time, YYYY-MM-DD. */
  due: string
  /** Optional time (HH:MM, Mexico City). Without it, the homework is due at the start of that day's class. */
  time?: string
  title: string
  detail?: string
  lesson?: string
}

/** Homework, newest last. Past items disappear automatically. */
export const HOMEWORK: Homework[] = [
  {
    due: '2026-10-13',
    title: 'Descríbete en ruso',
    detail: 'Escribe una descripción de ti mismo usando los adjetivos y adverbios vistos en clase (lección 3.4).',
    lesson: '3.4',
  },
]

export interface Reminder { date?: string; text: string }

/** Short notices (no class on a holiday, bring the workbook…). Dated ones hide after their date. */
export const REMINDERS: Reminder[] = [
  { date: '2026-12-15', text: '📝 Martes 15 de diciembre: examen final (lecciones 4.1–4.3) y último día de clases.' },
  { date: '2026-10-27', text: '📝 Examen: martes 27 de octubre.' },
  { date: '2026-10-31', text: '🎃 Fiesta de Halloween en el restaurante Kolobok (Колобо́к): sábado 31 de octubre.' },
  { text: '¿Te perdiste una clase? Las grabaciones de clases anteriores están disponibles: pídeselas a Aldo.' },
]

// ---------------------------------------------------------------- time zone helpers

/** Offset (minutes) of `tz` from UTC at a given instant. */
function tzOffset(at: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(at)
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value)
  const asUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return (asUTC - at.getTime()) / 60000
}

/** The instant when the wall clock in `tz` reads y-m-d h:min. */
export function zonedInstant(y: number, m: number, d: number, h: number, min: number, tz = CLASS_TZ): Date {
  const guess = Date.UTC(y, m - 1, d, h, min)
  const off1 = tzOffset(new Date(guess), tz)
  const t = guess - off1 * 60000
  const off2 = tzOffset(new Date(t), tz) // second pass handles DST edges
  return new Date(guess - off2 * 60000)
}

/** Calendar date (y, m, d, weekday) in `tz` for an instant. */
function zonedDate(at: Date, tz = CLASS_TZ) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' }).formatToParts(at)
  const get = (t: string) => parts.find((p) => p.type === t)!.value
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { y: Number(get('year')), m: Number(get('month')), d: Number(get('day')), wd }
}

export interface ClassSession { start: Date; title: string; special: boolean }

const ymd = (d: Date) => d.toISOString().slice(0, 10) // for the UTC-midnight dates used below

/** The next `n` class start times (including one that started up to 90 minutes ago), up to LAST_CLASS. */
export function upcomingClasses(n = 3, now = new Date()): ClassSession[] {
  const out: ClassSession[] = []
  const today = zonedDate(now)
  for (let i = 0; out.length < n && i < 21; i++) {
    const day = new Date(Date.UTC(today.y, today.m - 1, today.d + i))
    const key = ymd(day)
    if (key > LAST_CLASS) break
    const wd = day.getUTCDay()
    for (const c of CLASSES.filter((c) => c.weekday === wd)) {
      const [h, min] = c.time.split(':').map(Number)
      const start = zonedInstant(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), h, min)
      if (start.getTime() > now.getTime() - 90 * 60000) out.push({ start, title: SPECIAL_CLASSES[key] ?? c.title, special: key in SPECIAL_CLASSES })
    }
  }
  return out.slice(0, n)
}

/** True once the last class of the course is over. */
export function courseOver(now = new Date()): boolean {
  const [y, m, d] = LAST_CLASS.split('-').map(Number)
  return now.getTime() > zonedInstant(y, m, d, 23, 59).getTime()
}

export function pendingHomework(now = new Date()): (Homework & { dueAt: Date })[] {
  return HOMEWORK.map((h) => {
    const [y, m, d] = h.due.split('-').map(Number)
    const [hh, mm] = (h.time ?? CLASSES.find((c) => c.weekday === new Date(Date.UTC(y, m - 1, d)).getUTCDay())?.time ?? '23:59').split(':').map(Number)
    return { ...h, dueAt: zonedInstant(y, m, d, hh, mm) }
  })
    .filter((h) => h.dueAt.getTime() > now.getTime())
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime())
}

export function activeReminders(now = new Date()): Reminder[] {
  const t = zonedDate(now)
  const todayKey = `${t.y}-${String(t.m).padStart(2, '0')}-${String(t.d).padStart(2, '0')}`
  return REMINDERS.filter((r) => !r.date || r.date >= todayKey)
}

/** iCalendar file with the recurring classes, so users can add them to their phone's calendar. The series end
 *  on LAST_CLASS, and special classes (the final exam) keep their own title on their day. */
export function classesIcs(): string {
  const days = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
  const first = upcomingClasses(14)
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const [ly, lm, ld] = LAST_CLASS.split('-').map(Number)
  const until = zonedInstant(ly, lm, ld, 23, 59).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const alarm = (title: string) => ['BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM']
  const events = CLASSES.flatMap((c, i) => {
    const s = first.find((f) => zonedDate(f.start).wd === c.weekday)?.start
    if (!s) return [] // no more classes on this weekday before the course ends
    const d = zonedDate(s)
    const date = `${d.y}${String(d.m).padStart(2, '0')}${String(d.d).padStart(2, '0')}`
    const [h, m] = c.time.split(':')
    const uid = `UID:ru-clase-${i}@rulingo`
    const series = [
      'BEGIN:VEVENT', uid, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${CLASS_TZ}:${date}T${h}${m}00`, 'DURATION:PT1H30M',
      `RRULE:FREQ=WEEKLY;BYDAY=${days[c.weekday]};UNTIL=${until}`, `SUMMARY:${c.title}`,
      ...alarm(c.title), 'END:VEVENT',
    ].join('\r\n')
    // Special days of this series (same weekday): an override of that one occurrence, with its own title.
    const overrides = first.filter((f) => f.special && zonedDate(f.start).wd === c.weekday).map((f) => {
      const o = zonedDate(f.start)
      const od = `${o.y}${String(o.m).padStart(2, '0')}${String(o.d).padStart(2, '0')}T${h}${m}00`
      return [
        'BEGIN:VEVENT', uid, `DTSTAMP:${stamp}`, `RECURRENCE-ID;TZID=${CLASS_TZ}:${od}`,
        `DTSTART;TZID=${CLASS_TZ}:${od}`, 'DURATION:PT1H30M', `SUMMARY:${f.title}`,
        ...alarm(f.title), 'END:VEVENT',
      ].join('\r\n')
    })
    return [series, ...overrides]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ru//clases//ES', ...events, 'END:VCALENDAR'].join('\r\n')
}

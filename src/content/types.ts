// Mirrors content/SCHEMA.md. Content files are hand/agent-written, so most fields are optional.

export type Pos =
  | 'noun' | 'verb' | 'adj' | 'adv' | 'pron' | 'num' | 'prep'
  | 'conj' | 'particle' | 'phrase' | 'interj'

export type Gender = 'm' | 'f' | 'n' | 'pl'

export interface VocabItem {
  id: string
  ru: string
  es: string
  pos?: Pos
  gender?: Gender
  plural?: string
  forms?: Partial<Record<Gender, string>>
  /** present: я…они́ (`tense: 'future'` when those forms are a future: бу́ду, ста́ну); past (from 4.2 on): m, f, n, pl. */
  conj?: { type?: string; tense?: 'future'; present?: Record<string, string>; past?: Record<string, string> }
  antonyms?: string[]
  synonyms?: string[]
  topic?: string
  /** Short A1 example sentence using the word (has its own recording). */
  example?: { ru: string; es: string }
  fromSlovar?: boolean
  sneak?: boolean
}

export interface Example { ru: string; es: string }

export interface GrammarPoint {
  id: string
  title: string
  explanationEs?: string
  tables?: { caption?: string; headers?: string[]; rows: string[][] }[]
  examples?: Example[]
  drill?: { kind: string; items: { base: string; forms: Record<string, string> }[] }
}

export interface Reading {
  id: string
  title?: string
  textRu: string
  textEs?: string
  questions?: { q: string; qEs?: string; choices: string[]; answer: number }[]
}

interface ExBase {
  id: string
  instructionEs?: string
  explanationEs?: string
  /** Spanish translation of the exercise with the answer filled in (shown after a correct answer). */
  es?: string
  tags?: string[]
  origin?: string
  /** A painting shown above the prompt (path under public/, e.g. img/food/chai-s-limonom.jpg). */
  image?: string
}

export type ContentExercise = ExBase & (
  | { type: 'fill_choice'; sentence: string; choices: string[]; answer: number }
  | { type: 'fill_typed'; sentence: string; answers: string[]; hint?: string }
  | { type: 'antonym' | 'synonym'; word: string; choices?: string[]; answers: string[] }
  | { type: 'conjugate'; verb: string; pronouns: string[]; answers: string[] }
  | { type: 'word_order'; words: string[]; answer: string; es?: string }
  | { type: 'translate'; direction: 'es-ru' | 'ru-es'; prompt: string; answers: string[] }
  | { type: 'match'; pairs: [string, string][] }
  | { type: 'sort'; categories: string[]; items: { text: string; category: string }[] }
  | { type: 'error_spot'; sentence: string; wrongWord: number; correction: string }
  | { type: 'transform'; prompt: string; answers: string[] }
  | { type: 'dialogue'; lines: { speaker: string; ru: string }[]; choices: string[]; answer: number }
)

export interface ListeningLine { speaker?: string; gender?: 'f' | 'm'; ru: string; /** Voice direction, 2–5 English words. */ tone?: string }

export interface CastMember {
  name: string
  gender: 'f' | 'm'
  age?: 'child' | 'young' | 'adult' | 'old'
  skin?: 'light' | 'medium' | 'dark'
  hair?: 'black' | 'brown' | 'blond' | 'red' | 'gray' | 'none'
  hairStyle?: 'short' | 'long' | 'bun' | 'curly' | 'ponytail' | 'bald'
  glasses?: boolean
  beard?: boolean
  top?: 'blue' | 'red' | 'green' | 'ochre' | 'gray' | 'teal'
}

export interface Listening {
  id: string
  title: string
  kind: 'dialogue' | 'story'
  cast?: CastMember[]
  /** Voice direction for the whole piece (English, ≤ 8 words). */
  scene?: string
  lines: ListeningLine[]
  es?: string
  questions: { q: string; choices: string[]; answer: number }[]
}

/** A handwritten note (shopping list, message to a neighbour…) read in cursive, with questions in Spanish. */
export interface CursiveNote {
  id: string
  title: string
  /** Lines as written, no stress marks. */
  lines: string[]
  es: string
  questions: { q: string; choices: string[]; answer: number }[]
}

export interface Lesson {
  id: string
  title: string
  titleEs?: string
  summaryEs?: string
  story?: { settingEs?: string; characters?: { name: string; descriptionEs?: string }[] }
  grammar?: GrammarPoint[]
  vocab?: VocabItem[]
  phrases?: { ru: string; es: string; noteEs?: string }[]
  sentences?: { ru: string; es: string; tags?: string[] }[]
  readings?: Reading[]
  listening?: Listening[]
  notes?: CursiveNote[]
  exercises?: ContentExercise[]
}

export interface Chapter {
  chapter: number
  title: string
  titleEs?: string
  source?: { textbookPages?: string; workbookPages?: string }
  lessons: Lesson[]
  sneakIns?: VocabItem[]
}

/** Supplementary pack (content/extra/*.json): lessons are merged into the book lessons by id. */
export interface ExtraPack {
  id: string
  lessons?: (Partial<Lesson> & { id: string })[]
  sneakIns?: (VocabItem & { lessonId?: string })[]
}

/** Summary of one class (content/class-notes/clase-NN.json). Written from the class recording, or inferred
 *  from the classes around it when it wasn't recorded. The private app has its own copy with real names,
 *  screenshots and the PDF (private/class-notes/); the public copy uses changed names and no book images. */
export interface ClassNote {
  id: string
  number: number
  /** YYYY-MM-DD */
  date: string
  lessons: string[]
  inferred?: boolean
  titleEs: string
  /** The short summary: what was done in class (this is what the app shows first). */
  brief?: ClassNoteBrief
  /** Long version (private copy only from now on). Markdown: what was done in class, 3–5 lines. */
  summaryEs?: string
  /** Anything worth saying about the recording itself (cut short, hard to hear…). */
  recordingNoteEs?: string
  sections?: ClassNoteSection[]
  vocab?: { ru: string; es: string; noteEs?: string }[]
  phrases?: { ru: string; es: string; noteEs?: string }[]
  exercisesEs?: string[]
  homeworkEs?: string
  /** Mistakes made in class, written so others can learn from them. */
  mistakes?: { said: string; correct: string; whyEs: string; who?: string }[]
  /** Points to review / doubts that came up. Markdown. */
  reviewEs?: string
  /** Private copy only: the PDF's file name in private/class-notes/pdf/. */
  pdf?: string
}

export interface ClassNoteBrief {
  lessonEs: string
  materialEs?: string
  /** Which earlier class this one continues. */
  continuesEs?: string
  /** In order; `time` = where it starts in the recording (m:ss). */
  activities: { time?: string; textEs: string }[]
  /** Only genuinely new concepts (not extra vocabulary), with where they were explained. */
  conceptsEs?: { textEs: string; sourceEs?: string }[]
  correctionsEs?: string
  homeworkEs?: string
  pendingEs?: string
  notesEs?: string
}

export interface ClassNoteSection {
  titleEs: string
  markdown?: string
  table?: { caption?: string; headers?: string[]; rows: string[][] }
  examples?: { ru: string; es: string }[]
  /** Private copy only: file name in private/class-notes/img/. */
  image?: string
  captionEs?: string
}

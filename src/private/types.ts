import type { ClassNote } from '../content/types'

/** Content that only exists in the private app (rulingo-private): copyrighted book pages, class notes with
 *  real names and screenshots, and the class PDFs. The public build resolves `virtual:private` to none.ts,
 *  so none of it can reach the published site. */
export interface PrivateContent {
  enabled: boolean
  notes: ClassNote[]
  /** file name → URL */
  noteImages: Record<string, string>
  notePdfs: Record<string, string>
  book: BookIndex | null
}

export interface BookIndex {
  books: { id: 'tb' | 'wb'; titleEs: string; pages: { pdf: number; book: number | null; url: string }[]; lessonStart: Record<string, number> }[]
}

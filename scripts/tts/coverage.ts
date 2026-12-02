// How much of a lesson has its Gemini recordings (clips that passed the Whisper check, listening pieces in the manifest).
//   npx tsx scripts/tts/coverage.ts 4.2 4.3 …
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { audioKey, fillGap, normalizeForAudio } from '../../src/lib/audioKey'

const ROOT = join(import.meta.dirname, '..', '..')
const qa = JSON.parse(readFileSync(join(import.meta.dirname, 'cache', 'qa38.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(join(ROOT, 'public', 'audio', 'manifest.json'), 'utf8'))
const files = ['chapters', 'extra'].flatMap((d) => readdirSync(join(ROOT, 'content', d)).filter((f) => f.endsWith('.json')).map((f) => join(ROOT, 'content', d, f)))

for (const id of process.argv.slice(2)) {
  const texts = new Set<string>()
  const pieces: string[] = []
  const add = (s?: string) => { if (s && /[а-яё]/i.test(s) && !/_{2,}/.test(s)) texts.add(normalizeForAudio(s)) }
  for (const f of files) for (const l of JSON.parse(readFileSync(f, 'utf8')).lessons ?? []) {
    if (l.id !== id) continue
    for (const v of l.vocab ?? []) { add(v.ru); add(v.example?.ru); v.antonyms?.forEach(add) }
    l.phrases?.forEach((p: any) => add(p.ru))
    l.sentences?.forEach((p: any) => add(p.ru))
    l.grammar?.forEach((g: any) => g.examples?.forEach((e: any) => add(e.ru)))
    l.readings?.forEach((r: any) => add(r.textRu))
    l.listening?.forEach((li: any) => pieces.push(li.id))
    for (const e of l.exercises ?? []) switch (e.type) {
      case 'fill_choice': add(fillGap(e.sentence, e.choices[e.answer])); break
      case 'fill_typed': add(fillGap(e.sentence, e.answers[0])); break
      case 'antonym': case 'synonym': add(e.word); add(e.answers[0]); break
      case 'translate': add(e.direction === 'es-ru' ? e.answers[0] : e.prompt); break
      case 'transform': add(e.prompt); add(e.answers[0]); break
      case 'word_order': add(e.answer); break
      case 'dialogue': e.lines.forEach((x: any) => add(x.ru.includes('___') ? fillGap(x.ru, e.choices[e.answer]) : x.ru)); break
      case 'conjugate': add(e.verb); break
      case 'error_spot': { const w = e.sentence.split(/\s+/); w[e.wrongWord] = e.correction; add(w.join(' ')); break }
    }
  }
  const done = [...texts].filter((t) => { const f = join(ROOT, 'public', 'audio', 'c2', `${audioKey(t)}.mp3`); return existsSync(f) && qa[f]?.ok })
  const heard = pieces.filter((p) => String(manifest.listening[p]?.file ?? '').includes('-g38-'))
  console.log(`${id}: ${done.length}/${texts.size} clips · ${heard.length}/${pieces.length} listening`)
}

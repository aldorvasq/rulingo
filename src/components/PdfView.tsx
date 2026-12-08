import { useEffect, useLayoutEffect, useRef, useState } from 'react'
// pdf.js, as in Firefox: phones can't show a PDF inside a web app (Android downloads it; an installed app on iPhone
// opens it with no way back). The legacy build also runs on older iPhones. Loaded only when a PDF is opened.
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import { Icon } from './ui'

GlobalWorkerOptions.workerSrc = workerUrl

const MIN = 1
const MAX = 4
const clamp = (z: number) => Math.min(MAX, Math.max(MIN, z))
/** iPhones leave a canvas blank past ~16.7 million pixels: big zooms are drawn at a lower resolution instead. */
const MAX_PIXELS = 16e6
/** Room under the last page for the tab bar. */
const BOTTOM = 112

function Page({ doc, n, width }: { doc: PDFDocumentProxy; n: number; width: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ratio, setRatio] = useState(Math.SQRT2) // height ÷ width: A4 until the page says otherwise

  useEffect(() => {
    let task: RenderTask | undefined
    let cancelled = false
    doc.getPage(n).then((page) => {
      if (cancelled) return
      const base = page.getViewport({ scale: 1 })
      setRatio(base.height / base.width)
      const scale = width / base.width
      const dpr = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (width * width * (base.height / base.width))))
      const viewport = page.getViewport({ scale: scale * dpr })
      // Drawn off-screen first, so while zooming the old picture stays (stretched) until the sharp one is ready.
      const off = document.createElement('canvas')
      off.width = Math.floor(viewport.width)
      off.height = Math.floor(viewport.height)
      task = page.render({ canvas: off, viewport })
      task.promise.then(() => {
        const c = canvas.current
        if (cancelled || !c) return
        c.width = off.width
        c.height = off.height
        c.getContext('2d')?.drawImage(off, 0, 0)
      }, () => {})
    })
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [doc, n, width])

  return <canvas ref={canvas} className="block rounded-sm bg-white shadow-[0_1px_4px_rgba(0,0,0,.18)]" style={{ width, height: width * ratio }} />
}

/** A PDF inside the app: pages fit the screen width; pinch, double-tap or the buttons zoom (up to 4×). */
export default function PdfView({ url }: { url: string }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [failed, setFailed] = useState(false)
  const [fit, setFit] = useState(0) // page width at 1×
  const [zoom, setZoom] = useState(1)
  const box = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const zoomRef = useRef(1)
  const pending = useRef<{ left: number; top: number } | null>(null)

  useEffect(() => {
    let alive = true
    const task = getDocument({ url })
    task.promise.then((d) => alive && setDoc(d), () => alive && setFailed(true))
    return () => {
      alive = false
      task.destroy()
    }
  }, [url])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setFit(Math.min(el.clientWidth - 16, 860))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /** Zoom keeping the point under (cx, cy) — box coordinates — where it is. */
  const zoomAt = useRef((next: number, cx: number, cy: number) => {
    const el = box.current
    const z = zoomRef.current
    next = clamp(next)
    if (!el || Math.abs(next - z) < 0.001) return
    const k = next / z
    pending.current = { left: (el.scrollLeft + cx) * k - cx, top: (el.scrollTop + cy) * k - cy }
    zoomRef.current = next
    setZoom(next)
  }).current

  useLayoutEffect(() => {
    const el = box.current
    if (el && pending.current) {
      el.scrollLeft = pending.current.left
      el.scrollTop = pending.current.top
      pending.current = null
    }
  }, [zoom])

  // Pinch and double-tap. The box only lets the browser pan (touch-action), so a pinch zooms the PDF, not the app.
  useEffect(() => {
    const el = box.current
    const content = inner.current
    if (!el || !content) return
    let pinch: { d: number; cx: number; cy: number; s: number } | null = null
    let lastTap = { t: 0, x: 0, y: 0 }
    const rel = (x: number, y: number) => {
      const r = el.getBoundingClientRect()
      return [x - r.left, y - r.top] as const
    }
    const dist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) return
      const [cx, cy] = rel((e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2)
      pinch = { d: dist(e.touches), cx, cy, s: 1 }
      content.style.transformOrigin = `${el.scrollLeft + cx}px ${el.scrollTop + cy}px`
    }
    const onMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return
      e.preventDefault()
      const z = zoomRef.current
      pinch.s = clamp((z * dist(e.touches)) / pinch.d) / z
      content.style.transform = `scale(${pinch.s})`
    }
    const onEnd = (e: TouchEvent) => {
      if (pinch) {
        if (e.touches.length < 2) {
          content.style.transform = ''
          zoomAt(zoomRef.current * pinch.s, pinch.cx, pinch.cy)
          pinch = null
          lastTap = { t: 0, x: 0, y: 0 }
        }
        return
      }
      if (e.touches.length || e.changedTouches.length !== 1) return
      const t = e.changedTouches[0]
      const now = Date.now()
      if (now - lastTap.t < 320 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 32) {
        e.preventDefault()
        const [cx, cy] = rel(t.clientX, t.clientY)
        zoomAt(zoomRef.current > 1.05 ? 1 : 2.5, cx, cy)
        lastTap = { t: 0, x: 0, y: 0 }
      } else lastTap = { t: now, x: t.clientX, y: t.clientY }
    }
    // Trackpad pinch (and Ctrl + wheel) on a computer.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      const [cx, cy] = rel(e.clientX, e.clientY)
      zoomAt(zoomRef.current * Math.exp(-e.deltaY / 150), cx, cy)
    }
    const stop = (e: Event) => e.preventDefault() // Safari's own pinch would zoom the whole app
    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd, { passive: false })
    el.addEventListener('touchcancel', onEnd)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('gesturestart', stop)
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', onEnd)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('gesturestart', stop)
    }
  }, [zoomAt])

  const step = (k: number) => {
    const el = box.current
    if (el) zoomAt(zoomRef.current * k, el.clientWidth / 2, el.clientHeight / 3)
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={box} className="absolute inset-0 overflow-auto overscroll-contain bg-soft" style={{ touchAction: 'pan-x pan-y' }}>
        <div ref={inner} className="flex w-max min-w-full flex-col items-center gap-3 px-2 pt-3" style={{ paddingBottom: BOTTOM }}>
          {failed ? (
            <p className="px-4 py-10 text-center text-muted">
              No se pudo abrir el PDF. <a className="font-bold text-brand underline" href={url} target="_blank" rel="noreferrer">Abrirlo aparte</a>
            </p>
          ) : !doc || !fit ? (
            <p className="py-10 text-center text-muted">Cargando el PDF…</p>
          ) : (
            Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} n={i + 1} width={Math.round(fit * zoom)} />)
          )}
        </div>
      </div>
      {doc && (
        <div className="pointer-events-none absolute inset-x-0 flex justify-end px-3" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 76px)' }}>
          <div className="pointer-events-auto flex overflow-hidden rounded-md border border-line bg-card/95 shadow-sm backdrop-blur">
            <button className="p-2.5 text-ink disabled:text-muted/50" onClick={() => step(1 / 1.5)} disabled={zoom <= MIN} aria-label="Alejar">
              <Icon name="zoomOut" size={20} />
            </button>
            <button className="min-w-12 border-x border-line px-1 text-xs font-bold tabular-nums text-muted" onClick={() => step(1 / zoomRef.current)}
              aria-label="Ajustar al ancho">{Math.round(zoom * 100)}%</button>
            <button className="p-2.5 text-ink disabled:text-muted/50" onClick={() => step(1.5)} disabled={zoom >= MAX} aria-label="Acercar">
              <Icon name="zoomIn" size={20} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

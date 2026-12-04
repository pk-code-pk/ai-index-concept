import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { int, plural, signed, signedPct } from "@/components/site/format"
import { QUAD_COLOR } from "@/components/site/essay/palette"
import { QUADRANTS, type EssayData, type Quadrant } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// The essay's central step, told as one figure that stays beside the text and changes as each paragraph
// scrolls past: every company by its two scores, the four groups, the tilt that turns the two scores into one
// gap, and that gap against how public comparables traded.
//
// One canvas. A scene is a full description of the picture (where each dot sits, its colour, which axes and
// lines show); moving to another scene interpolates from whatever is on screen to that description over a
// fixed time with an ease-out, then stops. Nothing runs while the reader is not changing scenes.

export type Scene = 0 | 1 | 2 | 3 | 4
const INK = [213, 218, 227]
const BRAND = "#4d8dff"
const DUR = [15, 100]
const OPP = [10, 90]
const GAP = [-52, 80]
const MEAN = [18, 96] // the vertical of the tilted view: the average of the two scores
const RET = [-60, 100]
const BIN_X = 4
const BIN_Y = 5
const TIME = 950
// globals of a scene, by index
const AX_SCORES = 0
const AX_TILT = 1
const AX_RETURN = 2
const MEDIANS = 3
const NAMES = 4
const BINS = 5
const TREND = 6

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const QUAD_RGB = QUADRANTS.map((q) => hex(QUAD_COLOR[q]))
const unit = (v: number, [a, b]: number[]) => (v - a) / (b - a)
const easeOut = (t: number) => 1 - (1 - t) ** 3
const clamp = (t: number) => Math.max(0, Math.min(1, t))

type Cell = { d: number; o: number; count: number; quad: number }
type Bin = { x0: number; y0: number; count: number }
type Model = { cells: Cell[]; bins: Bin[]; slope: number; intercept: number; r2: number; medD: number; medO: number }
type Frame = { pos: Float32Array; ink: Float32Array; g: Float32Array } // per cell: x, y in plot units; r, g, b, a

function buildModel(essay: EssayData): Model {
  const cells = essay.quadrants.cells.map(([d, o, count, quad]) => ({ d, o, count, quad }))
  const m = new Map<string, Bin>()
  for (const [margin, ret] of essay.mosCompany.points) {
    const bx = Math.floor(margin / BIN_X)
    const by = Math.floor(ret / BIN_Y)
    const k = `${bx}|${by}`
    const hit = m.get(k)
    if (hit) hit.count++
    else m.set(k, { x0: bx * BIN_X, y0: by * BIN_Y, count: 1 })
  }
  const { slope, intercept, r2 } = essay.mosCompany.regression
  return { cells, bins: [...m.values()], slope, intercept, r2, medD: essay.thresholds.d, medO: essay.thresholds.o }
}

/** The complete picture for one scene. */
function sceneFrame(model: Model, scene: Scene): Frame {
  const n = model.cells.length
  const pos = new Float32Array(n * 2)
  const ink = new Float32Array(n * 4)
  model.cells.forEach((c, i) => {
    const tilted = scene >= 3
    pos[i * 2] = tilted ? unit(c.d - c.o, GAP) : unit(c.d, DUR)
    pos[i * 2 + 1] = tilted ? unit((c.d + c.o) / 2, MEAN) : unit(c.o, OPP)
    const rgb = scene === 0 ? INK : QUAD_RGB[c.quad]
    const offDiagonal = c.quad === 1 || c.quad === 2 // Fortress and Hail Mary: strong on one score, weak on the other
    ink.set([rgb[0], rgb[1], rgb[2], scene === 0 ? 0.5 : scene === 2 ? (offDiagonal ? 0.9 : 0.1) : scene === 4 ? 0 : 0.72], i * 4)
  })
  const g = new Float32Array(7)
  g[AX_SCORES] = scene <= 2 ? 1 : 0
  g[AX_TILT] = scene === 3 ? 1 : 0
  g[AX_RETURN] = scene === 4 ? 1 : 0
  g[MEDIANS] = scene === 1 || scene === 2 ? 1 : 0
  g[NAMES] = scene === 1 || scene === 2 ? 1 : 0
  g[BINS] = scene === 4 ? 1 : 0
  g[TREND] = scene === 4 ? 1 : 0
  return { pos, ink, g }
}

const blank = (f: Frame): Frame => ({ pos: f.pos.slice(), ink: f.ink.map((v, i) => (i % 4 === 3 ? 0 : v)), g: f.g.slice() })

type Geometry = { size: number; left: number; top: number; w: number; h: number; k: number }
const geometry = (size: number): Geometry => {
  const left = 48
  const top = 16
  return { size, left, top, w: size - left - 14, h: size - top - 44, k: Math.max(0.7, size / 520) }
}
const cellRadius = (count: number, k: number) => (1.1 + Math.sqrt(count) * 0.62) * k
const binRadius = (count: number, k: number) => (0.9 + Math.sqrt(count) * 0.52) * k

function draw(cv: HTMLCanvasElement, model: Model, f: Frame, geo: Geometry, hover: Hover | null) {
  const g = cv.getContext("2d")
  if (!g) return
  const dpr = cv.width / geo.size
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, geo.size, geo.size)
  const { left, top, w, h, k } = geo
  const X = (u: number) => left + u * w
  const Y = (u: number) => top + (1 - u) * h
  g.font = '12px "Geist Variable", sans-serif'
  g.lineWidth = 1

  const axes = (alpha: number, xs: { v: number; text: string }[], xDomain: number[], ys: { v: number; text: string }[], yDomain: number[], xLabel: string, yLabel: string, zeroX: boolean, zeroY: boolean) => {
    if (alpha < 0.01) return
    g.globalAlpha = alpha
    g.strokeStyle = "rgba(255,255,255,0.06)"
    g.fillStyle = "#8d95a5"
    g.setLineDash([])
    g.textBaseline = "middle"
    g.textAlign = "center"
    for (const t of xs) {
      const x = Math.round(X(unit(t.v, xDomain))) + 0.5
      g.beginPath()
      g.moveTo(x, top)
      g.lineTo(x, top + h)
      g.stroke()
      g.fillText(t.text, x, top + h + 14)
    }
    g.textAlign = "right"
    for (const t of ys) {
      const y = Math.round(Y(unit(t.v, yDomain))) + 0.5
      g.beginPath()
      g.moveTo(left, y)
      g.lineTo(left + w, y)
      g.stroke()
      g.fillText(t.text, left - 8, y)
    }
    g.strokeStyle = "rgba(255,255,255,0.22)"
    if (zeroX) {
      const x = Math.round(X(unit(0, xDomain))) + 0.5
      g.beginPath()
      g.moveTo(x, top)
      g.lineTo(x, top + h)
      g.stroke()
    }
    if (zeroY) {
      const y = Math.round(Y(unit(0, yDomain))) + 0.5
      g.beginPath()
      g.moveTo(left, y)
      g.lineTo(left + w, y)
      g.stroke()
    }
    g.textAlign = "center"
    g.fillText(xLabel, left + w / 2, top + h + 34)
    g.save()
    g.translate(12, top + h / 2)
    g.rotate(-Math.PI / 2)
    g.fillText(yLabel, 0, 0)
    g.restore()
    g.globalAlpha = 1
  }
  const plain = (vs: number[]) => vs.map((v) => ({ v, text: String(v) }))
  const gapTicks = [-40, -20, 0, 20, 40, 60, 80].map((v) => ({ v, text: signed(v, 0) }))
  axes(f.g[AX_SCORES], plain([20, 40, 60, 80, 100]), DUR, plain([20, 40, 60, 80]), OPP, "Durability", "Opportunity", false, false)
  axes(f.g[AX_TILT], gapTicks, GAP, [], MEAN, "Margin of safety: durability minus opportunity", "Average of the two scores", true, false)
  axes(f.g[AX_RETURN], gapTicks, GAP, [-50, -25, 0, 25, 50, 75, 100].map((v) => ({ v, text: signedPct(v, 0) })), RET, "Margin of safety: durability minus opportunity", "", true, true)

  // the two medians draw out from the axes
  const med = f.g[MEDIANS]
  if (med > 0.01) {
    g.strokeStyle = "rgba(255,255,255,0.4)"
    g.setLineDash([3, 4])
    const mx = Math.round(X(unit(model.medD, DUR))) + 0.5
    const my = Math.round(Y(unit(model.medO, OPP))) + 0.5
    g.beginPath()
    g.moveTo(mx, top + h)
    g.lineTo(mx, top + h - h * med)
    g.moveTo(left, my)
    g.lineTo(left + w * med, my)
    g.stroke()
    g.setLineDash([])
  }

  // the cells
  const n = model.cells.length
  for (let i = 0; i < n; i++) {
    const a = f.ink[i * 4 + 3]
    if (a < 0.01) continue
    g.fillStyle = `rgba(${f.ink[i * 4] | 0},${f.ink[i * 4 + 1] | 0},${f.ink[i * 4 + 2] | 0},${a.toFixed(3)})`
    g.beginPath()
    g.arc(X(f.pos[i * 2]), Y(f.pos[i * 2 + 1]), cellRadius(model.cells[i].count, k), 0, Math.PI * 2)
    g.fill()
  }

  // the return view: companies grouped by gap and comparable return
  const bins = f.g[BINS]
  if (bins > 0.01) {
    g.fillStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${(0.42 * bins).toFixed(3)})`
    for (const b of model.bins) {
      g.beginPath()
      g.arc(X(unit(b.x0 + BIN_X / 2, GAP)), Y(unit(b.y0 + BIN_Y / 2, RET)), binRadius(b.count, k), 0, Math.PI * 2)
      g.fill()
    }
  }

  // the fitted trend draws from left to right
  const trend = f.g[TREND]
  if (trend > 0.01) {
    const x0 = GAP[0] + 2
    const x1 = x0 + (GAP[1] - x0) * trend
    g.strokeStyle = BRAND
    g.lineWidth = 2
    g.lineCap = "round"
    g.beginPath()
    g.moveTo(X(unit(x0, GAP)), Y(unit(model.slope * x0 + model.intercept, RET)))
    g.lineTo(X(unit(x1, GAP)), Y(unit(model.slope * x1 + model.intercept, RET)))
    g.stroke()
    g.lineWidth = 1
  }

  // names of the four groups and the median values, once the lines are in
  const names = f.g[NAMES]
  if (names > 0.01) {
    g.globalAlpha = names
    g.fillStyle = "#c9cfda"
    g.font = '500 13px "Geist Variable", sans-serif'
    g.textBaseline = "alphabetic"
    g.textAlign = "left"
    g.fillText("Hail Mary", left + 12, top + 22)
    g.fillText("Cooked", left + 12, top + h - 12)
    g.textAlign = "right"
    g.fillText("Star", left + w - 12, top + 22)
    g.fillText("Fortress", left + w - 12, top + h - 12)
    g.font = '12px "Geist Variable", sans-serif'
    g.fillStyle = "#8d95a5"
    g.textAlign = "left"
    g.fillText(`Median ${model.medD}`, X(unit(model.medD, DUR)) + 7, top + h - 12)
    g.textAlign = "right"
    g.fillText(`Median ${model.medO}`, left + w - 12, Y(unit(model.medO, OPP)) - 8)
    g.globalAlpha = 1
  }

  if (hover) {
    g.strokeStyle = "#ffffff"
    g.lineWidth = 1.5
    g.beginPath()
    g.arc(hover.x, hover.y, hover.r + 2, 0, Math.PI * 2)
    g.stroke()
  }
}

type Hover = { x: number; y: number; r: number; title: string; rows: [string, string][] }

function StoryCanvas({ essay, scene, label }: { essay: EssayData; scene: Scene; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const model = useMemo(() => buildModel(essay), [essay])
  const state = useRef<{ cur: Frame; from: Frame; to: Frame; t0: number; raf: number; geo: Geometry; seen: boolean; hover: Hover | null } | null>(null)
  const [tip, setTip] = useState<Hover | null>(null)
  const sceneRef = useRef(scene)
  sceneRef.current = scene

  const paint = () => {
    const s = state.current
    if (s && canvas.current && s.geo.size > 0) draw(canvas.current, model, s.cur, s.geo, s.hover)
  }

  const run = (to: Frame) => {
    const s = state.current
    if (!s) return
    cancelAnimationFrame(s.raf)
    s.from = { pos: s.cur.pos.slice(), ink: s.cur.ink.slice(), g: s.cur.g.slice() }
    s.to = to
    s.t0 = performance.now()
    const step = (now: number) => {
      const t = clamp((now - s.t0) / TIME)
      const e = easeOut(t)
      const late = easeOut(clamp((t - 0.35) / 0.65)) // lines draw after the dots have mostly settled
      for (let i = 0; i < s.cur.pos.length; i++) s.cur.pos[i] = s.from.pos[i] + (s.to.pos[i] - s.from.pos[i]) * e
      for (let i = 0; i < s.cur.ink.length; i++) s.cur.ink[i] = s.from.ink[i] + (s.to.ink[i] - s.from.ink[i]) * e
      for (let i = 0; i < s.cur.g.length; i++) {
        const drawsIn = (i === MEDIANS || i === TREND || i === NAMES) && s.to.g[i] > s.from.g[i]
        s.cur.g[i] = s.from.g[i] + (s.to.g[i] - s.from.g[i]) * (drawsIn ? late : e)
      }
      paint()
      if (t < 1) s.raf = requestAnimationFrame(step)
    }
    s.raf = requestAnimationFrame(step)
  }

  // set up once: size the canvas to its box, and start empty so the first scene draws in when it is first seen
  useLayoutEffect(() => {
    const el = box.current
    const cv = canvas.current
    if (!el || !cv) return
    const first = sceneFrame(model, sceneRef.current)
    const s = { cur: blank(first), from: first, to: first, t0: 0, raf: 0, geo: geometry(0), seen: false, hover: null as Hover | null }
    s.cur.g.fill(0)
    s.cur.g[AX_SCORES] = first.g[AX_SCORES]
    s.cur.g[AX_TILT] = first.g[AX_TILT]
    s.cur.g[AX_RETURN] = first.g[AX_RETURN]
    state.current = s
    const fit = () => {
      const size = Math.floor(el.clientWidth)
      if (!size) return
      const dpr = Math.min(2, devicePixelRatio || 1)
      cv.width = size * dpr
      cv.height = size * dpr
      s.geo = geometry(size)
      paint()
    }
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    fit()
    void document.fonts?.ready.then(paint)
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        io.disconnect()
        s.seen = true
        run(sceneFrame(model, sceneRef.current))
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => {
      ro.disconnect()
      io.disconnect()
      cancelAnimationFrame(s.raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model])

  useEffect(() => {
    const s = state.current
    if (!s || !s.seen) return
    s.hover = null
    setTip(null)
    run(sceneFrame(model, scene))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, model])

  // the mark under the pointer, in whichever view is showing
  const find = (px: number, py: number): Hover | null => {
    const s = state.current
    if (!s) return null
    const { left, top, w, h, k } = s.geo
    let best: Hover | null = null
    let bestD = Infinity
    if (s.cur.g[BINS] > 0.5) {
      for (const b of model.bins) {
        const x = left + unit(b.x0 + BIN_X / 2, GAP) * w
        const y = top + (1 - unit(b.y0 + BIN_Y / 2, RET)) * h
        const r = binRadius(b.count, k)
        const dist = Math.hypot(px - x, py - y)
        if (dist < Math.max(r + 5, 9) && dist < bestD) {
          bestD = dist
          best = { x, y, r, title: plural(b.count, "company", "companies"), rows: [["Margin of safety", `${signed(b.x0, 0)} to ${signed(b.x0 + BIN_X, 0)}`], ["Comparable return", `${signedPct(b.y0, 0)} to ${signedPct(b.y0 + BIN_Y, 0)}`]] }
        }
      }
      return best
    }
    model.cells.forEach((c, i) => {
      if (s.cur.ink[i * 4 + 3] < 0.05) return
      const x = left + s.cur.pos[i * 2] * w
      const y = top + (1 - s.cur.pos[i * 2 + 1]) * h
      const r = cellRadius(c.count, k)
      const dist = Math.hypot(px - x, py - y)
      if (dist < Math.max(r + 5, 9) && dist < bestD) {
        bestD = dist
        const rows: [string, string][] = [["Durability", String(c.d)], ["Opportunity", String(c.o)]]
        if (s.cur.g[AX_TILT] > 0.5) rows.push(["Margin of safety", signed(c.d - c.o)])
        if (sceneRef.current > 0) rows.push(["Quadrant", QUADRANTS[c.quad]])
        best = { x, y, r, title: plural(c.count, "company", "companies"), rows }
      }
    })
    return best
  }
  const onMove = (e: React.PointerEvent) => {
    const s = state.current
    const cv = canvas.current
    if (!s || !cv) return
    const rect = cv.getBoundingClientRect()
    const hit = find(e.clientX - rect.left, e.clientY - rect.top)
    if (hit?.x === s.hover?.x && hit?.y === s.hover?.y) return
    s.hover = hit
    setTip(hit)
    paint()
  }
  const onLeave = () => {
    const s = state.current
    if (!s || !s.hover) return
    s.hover = null
    setTip(null)
    paint()
  }

  // the card keeps its last content while it fades out, and never travels: it is placed, then shown
  const [shown, setShown] = useState<Hover | null>(null)
  useEffect(() => {
    if (tip) setShown(tip)
  }, [tip])
  return (
    <div ref={box} className="relative aspect-square w-full" data-testid="story-canvas" data-scene={scene}>
      <canvas ref={canvas} role="img" aria-label={label} className="absolute inset-0 size-full touch-pan-y" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={onLeave} />
      {shown && (
        <div aria-hidden="true" className="pointer-events-none absolute z-10 w-max max-w-[240px] -translate-x-1/2 -translate-y-full rounded-lg border border-[var(--line)] bg-[#0e0f12] px-3 py-2 text-xs shadow-xl transition-opacity duration-150 ease-out" style={{ left: shown.x, top: shown.y - shown.r - 10, opacity: tip ? 1 : 0 }} data-testid="story-tip">
          <p className="font-medium text-white">{shown.title}</p>
          <div className="mt-1.5 space-y-1 tabular-nums">
            {shown.rows.map(([k, v]) => (
              <p key={k} className="flex justify-between gap-5 text-muted-foreground">
                <span>{k}</span>
                <span className="text-[#e3e6ec]">{v}</span>
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export type StoryStep = { title: string; body: ReactNode }

/** Which paragraph is being read: the last one whose top has passed 60% of the way down the window. */
function useActiveStep(count: number) {
  const list = useRef<HTMLOListElement>(null)
  const [active, setActive] = useState(0)
  useEffect(() => {
    let raf = 0
    const check = () => {
      raf = 0
      const items = list.current?.querySelectorAll<HTMLElement>("[data-step]")
      if (!items) return
      const line = innerHeight * 0.6
      let current = 0
      items.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) current = i
      })
      setActive(current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", onScroll)
    }
  }, [count])
  return { list, active }
}

export function storySteps(essay: EssayData): StoryStep[] {
  const q = essay.quadrants.quad
  return [
    { title: "Start with two scores", body: `Every company in the essay's snapshot, ${int(essay.quadrants.n)} of them, placed by durability across and opportunity up. A larger dot holds more companies.` },
    { title: "Split each at its median", body: `The middle values, ${essay.thresholds.d} and ${essay.thresholds.o}, cut the field into Ciridae's four groups: Stars, Fortresses, Hail Marys and Cooked.` },
    { title: "The scores pull apart", body: `Most companies are strong on one score and weak on the other: ${int(q[1])} Fortresses and ${int(q[2])} Hail Marys, against ${int(q[0])} Stars and ${int(q[3])} Cooked. What shields a business from AI tends to leave AI less to improve.` },
    { title: "Subtract one from the other", body: "Durability minus opportunity is what the essay calls the margin of safety. Tilt the map and that gap runs left to right: exposed on the left, protected on the right." },
    { title: "Then ask the market", body: `Swap the vertical for the six month return of each company's public comparables. The wider the gap, the better the peers held up: about ${essay.mosCompany.regression.slope.toFixed(2)} points of return per point of gap, r² ${essay.mosCompany.regression.r2.toFixed(2)}.` },
  ]
}

const HEAD: { number: string; title: string }[] = [
  { number: "1", title: "Every company by durability and opportunity" },
  { number: "1", title: "Four groups, split at the medians" },
  { number: "1", title: "Few companies are strong on both" },
  { number: "1", title: "The same companies, tilted to show the gap" },
  { number: "2", title: "A wider gap went with better comparable returns" },
]

/** Desktop, motion allowed: paragraphs scroll on the left, the figure stays in view on the right and follows them. */
export function GapStory({ essay, note }: { essay: EssayData; note: (scene: Scene) => ReactNode }) {
  const steps = useMemo(() => storySteps(essay), [essay])
  const { list, active } = useActiveStep(steps.length)
  const scene = active as Scene
  const head = HEAD[scene]
  const label = `Figure ${head.number}: ${head.title}. ${steps[scene].title}.`
  return (
    <div className="grid grid-cols-[minmax(0,320px)_minmax(0,1fr)] gap-x-14" data-testid="gap-story" data-scene={scene}>
      <ol ref={list} className="pb-[26svh]">
        {steps.map((s, i) => (
          <li key={i} data-step={i} className={cn("flex min-h-[78svh] flex-col justify-center py-10 transition-opacity duration-300 ease-out first:min-h-[52svh] first:justify-start first:pt-2", i === active ? "opacity-100" : "opacity-35")}>
            <h3 className="text-[19px] leading-snug font-medium tracking-[-0.015em] text-white">{s.title}</h3>
            <p className="mt-3 text-base leading-[1.65] text-pretty text-[#c9cfda]">{s.body}</p>
          </li>
        ))}
      </ol>
      <div>
        <figure className="sticky top-[88px] mx-auto w-full max-w-[min(100%,calc(100svh-15rem))]">
          <figcaption className="flex min-h-[44px] items-start text-[15px] leading-snug font-medium text-white">
            <p key={scene} className="motion-safe:animate-[screen-in_260ms_ease-out_both]">
              <span className="mr-2 font-normal text-muted-foreground tabular-nums">Figure {head.number}</span>
              {head.title}
            </p>
          </figcaption>
          <StoryCanvas essay={essay} scene={scene} label={label} />
          <div key={scene >= 4 ? "trend" : scene >= 1 ? "groups" : "plain"} className="mt-3 min-h-[40px] text-xs leading-relaxed text-muted-foreground motion-safe:animate-[screen-in_260ms_ease-out_both]">
            {scene >= 1 && scene <= 3 && (
              <ul className="flex flex-wrap gap-x-5 gap-y-1.5">
                {QUADRANTS.map((q: Quadrant, i) => (
                  <li key={q} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: QUAD_COLOR[q] }} />
                    <span>
                      <span className="text-white">{q}</span> {int(essay.quadrants.quad[i])}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {scene === 4 && (
              <p className="flex items-center gap-2">
                <span className="h-0.5 w-4 rounded-full bg-brand" />
                Fitted trend, r² {essay.mosCompany.regression.r2.toFixed(2)}. Companies are grouped into cells for drawing.
              </p>
            )}
            {scene === 0 && <p>Larger dots hold more companies.</p>}
            <div className="mt-1.5">{note(scene)}</div>
          </div>
        </figure>
      </div>
    </div>
  )
}

/** True from 1024px when the reader has not asked for reduced motion. Otherwise the page shows static figures in order. */
export function useStoryMode() {
  const query = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)"
  const [on, setOn] = useState(() => typeof matchMedia === "function" && matchMedia(query).matches)
  useEffect(() => {
    const mq = matchMedia(query)
    const sync = () => setOn(mq.matches)
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])
  return on
}

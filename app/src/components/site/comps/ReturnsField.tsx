import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { signedPct, usdB } from "@/components/site/format"
import { matchesText } from "@/lib/site-query"
import type { PublicCompsData } from "@/lib/site-data"

// Every listed comparable as one dot on a shared six month return axis, one row per sector. Choosing a sector
// opens its row into one row per industry: the same dots move down into their industries and the sectors below
// make room, so nothing is swapped out. One canvas, drawn only while a change is in flight.
//
// The block under the field (the tables) is passed in as children: when the field changes height it is set to
// its new height at once and the block slides from its old place with a single transform, so no layout work
// happens during the motion.

const X0 = -75
const X1 = 125
const TOP = 36 // room for the axis
const ROW = 26
const SEG = 20
const TIME = 720
const CURVE = "cubic-bezier(0.215, 0.61, 0.355, 1)" // the same ease-out the canvas uses
const INK = "213,218,227"
const BRAND = "#4d8dff"

const easeOut = (t: number) => 1 - (1 - t) ** 3
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

type Dot = { sector: number; seg: number; ticker: string; name: string; ret: number; mcap: number | null; jitter: number; first: boolean } // first: the first listing of this ticker in its sector
type Model = { dots: Dot[]; sectors: { slug: string; name: string; move: number | null; segs: string[] }[]; missing: number }
type Plan = { rowY: number[]; segY: number[]; height: number }
type Hover = { x: number; y: number; dot: Dot }

// a steady value from -1 to 1 for a ticker, so a dot keeps its place in the row from visit to visit
function spread(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return ((h >>> 0) / 4294967295) * 2 - 1
}

function buildModel(comps: PublicCompsData): Model {
  const dots: Dot[] = []
  let missing = 0
  const sectors = comps.verticals.map((v, i) => {
    const seen = new Set<string>()
    v.segments.forEach((s, j) => {
      for (const c of s.comps) {
        if (c.ret6m === null) missing++
        else dots.push({ sector: i, seg: j, ticker: c.ticker, name: c.name, ret: c.ret6m, mcap: c.mcapB, jitter: spread(c.ticker), first: !seen.has(c.ticker) })
        seen.add(c.ticker)
      }
    })
    return { slug: v.slug, name: v.name, move: v.move6m, segs: v.segments.map((s) => s.industry) }
  })
  return { dots, sectors, missing }
}

function plan(model: Model, open: number, expand = true): Plan {
  const rowY: number[] = []
  const segY: number[] = []
  let y = TOP
  model.sectors.forEach((s, i) => {
    rowY.push(y + ROW / 2)
    y += ROW
    if (i === open && expand) {
      for (let j = 0; j < s.segs.length; j++) {
        segY.push(y + SEG / 2)
        y += SEG
      }
      y += 10
    }
  })
  return { rowY, segY, height: y + 6 }
}

function fitText(g: CanvasRenderingContext2D, text: string, width: number) {
  if (g.measureText(text).width <= width) return text
  let t = text
  while (t.length > 2 && g.measureText(`${t}…`).width > width) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

type Props = {
  comps: PublicCompsData
  /** Slug of the open sector, if any. */
  open: string | undefined
  /** Free text: matching companies stay bright, the rest fall back. */
  search: string | undefined
  /** Tickers this app has scored itself, upper case. They carry a ring. */
  ours: Set<string>
  onOpen: (slug: string | null) => void
  /** False keeps one row per sector and only lights the open one (phones, where the open rows would run too long). */
  expand?: boolean
  /** What sits under the field. It slides with the field's height. */
  children: ReactNode
}

export function ReturnsField({ comps, open, search, ours, onOpen, expand = true, children }: Props) {
  const model = useMemo(() => buildModel(comps), [comps])
  const openIndex = open ? model.sectors.findIndex((s) => s.slug === open) : -1
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const below = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(() => plan(model, openIndex, expand).height)
  const [tip, setTip] = useState<Hover | null>(null)
  const [shown, setShown] = useState<Hover | null>(null)
  const live = useRef<{
    y: Float32Array
    a: Float32Array
    rowY: Float32Array
    fromY: Float32Array
    fromA: Float32Array
    fromRow: Float32Array
    plan: Plan
    was: { index: number; segY: number[] } // the sector that was open before, for its industry names to fade out
    e: number
    raf: number
    width: number
    hover: Hover | null
    hoverRow: number
    drawn: number // canvas height in CSS px
  } | null>(null)
  const openRef = useRef(openIndex)
  const searchRef = useRef(search)
  const expandRef = useRef(expand)
  expandRef.current = expand
  const oursRef = useRef(ours)
  const touch = useRef(false)
  openRef.current = openIndex
  searchRef.current = search
  oursRef.current = ours
  const isOurs = (d: Dot) => oursRef.current.has(d.ticker.toUpperCase())

  const labelWidth = (w: number) => (w < 560 ? 118 : 176)
  const X = (ret: number, w: number) => {
    const lw = labelWidth(w)
    return lw + Math.max(0, Math.min(1, (ret - X0) / (X1 - X0))) * (w - lw - 12)
  }
  const radius = (w: number) => (w < 560 ? 2.1 : 2.6)

  const target = (p: Plan, index: number) => {
    const n = model.dots.length
    const y = new Float32Array(n)
    const a = new Float32Array(n)
    const q = searchRef.current
    model.dots.forEach((d, i) => {
      y[i] = d.sector === index && p.segY.length ? p.segY[d.seg] + d.jitter * 3 : p.rowY[d.sector] + d.jitter * 7
      const opened = d.sector === index && p.segY.length > 0
      // a company matched to several industries of one sector is one dot on the sector's row, and one per industry once the sector is open
      a[i] = !opened && !d.first ? 0 : q ? (matchesText(q, d.name, d.ticker) ? 1 : 0.07) : index < 0 ? 0.5 : d.sector === index ? 0.85 : 0.2
    })
    return { y, a }
  }

  const paint = () => {
    const s = live.current
    const cv = canvas.current
    if (!s || !cv || !s.width) return
    const g = cv.getContext("2d")
    if (!g) return
    const w = s.width
    const dpr = cv.width / w
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, w, s.drawn)
    const lw = labelWidth(w)
    const index = openRef.current
    const bottom = s.drawn

    // axis: ticks along the top, hairlines down the whole field
    g.font = '12px "Geist Variable", sans-serif'
    g.textBaseline = "middle"
    g.textAlign = "center"
    for (const t of [-50, 0, 50, 100]) {
      const x = Math.round(X(t, w)) + 0.5
      g.strokeStyle = t === 0 ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.07)"
      g.beginPath()
      g.moveTo(x, TOP - 6)
      g.lineTo(x, bottom)
      g.stroke()
      g.fillStyle = "#8d95a5"
      g.fillText(signedPct(t, 0), x, 14)
    }
    g.textAlign = "left"
    g.fillStyle = "#8d95a5"
    g.fillText(w < 560 ? "6 mo return" : "Six month return", 0, 14)

    if (s.hoverRow >= 0) {
      g.fillStyle = "rgba(255,255,255,0.05)"
      g.fillRect(0, s.rowY[s.hoverRow] - ROW / 2, w, ROW)
    }

    // sector names and their average move
    model.sectors.forEach((sec, i) => {
      const y = s.rowY[i]
      const on = i === index
      g.font = `${on ? "500 " : ""}13px "Geist Variable", sans-serif`
      g.fillStyle = on ? "#ffffff" : index < 0 ? "#c9cfda" : "#8d95a5"
      g.fillText(fitText(g, sec.name, lw - 14), 0, y)
      if (sec.move !== null) {
        const x = Math.round(X(sec.move, w)) + 0.5
        g.strokeStyle = on || index < 0 ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.35)"
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(x, y - 8)
        g.lineTo(x, y + 8)
        g.stroke()
        g.lineWidth = 1
      }
    })

    // industry names: the open sector's fade in, the one just closed fades out
    const names = (sector: number, ys: number[], alpha: number) => {
      if (sector < 0 || alpha < 0.02) return
      g.globalAlpha = alpha
      g.font = '12px "Geist Variable", sans-serif'
      g.fillStyle = "#8d95a5"
      model.sectors[sector].segs.forEach((name, j) => {
        if (ys[j] !== undefined) g.fillText(fitText(g, name, lw - 26), 12, ys[j])
      })
      g.globalAlpha = 1
    }
    // the old names leave early and the new ones arrive late, so neither is read through rows that are still moving
    if (s.was.index !== index) names(s.was.index, s.was.segY, Math.max(0, 1 - s.e * 3))
    names(index, s.plan.segY, s.was.index === index ? 1 : Math.max(0, (s.e - 0.92) * 12.5))

    // the companies
    const r = radius(w)
    const dots = model.dots
    for (let i = 0; i < dots.length; i++) {
      const a = s.a[i]
      if (a < 0.02) continue
      g.fillStyle = `rgba(${INK},${a.toFixed(2)})`
      g.beginPath()
      g.arc(X(dots[i].ret, w), s.y[i], r, 0, Math.PI * 2)
      g.fill()
    }
    // the companies this app scored itself: a ring, so they can be found without being mistaken for the rest
    g.lineWidth = 1.5
    for (let i = 0; i < dots.length; i++) {
      if (!isOurs(dots[i]) || s.a[i] < 0.03) continue
      const a = Math.max(0.55, s.a[i])
      g.strokeStyle = BRAND
      g.globalAlpha = a
      g.beginPath()
      g.arc(X(dots[i].ret, w), s.y[i], r + 3, 0, Math.PI * 2)
      g.stroke()
    }
    g.globalAlpha = 1
    if (s.hover) {
      g.strokeStyle = "#ffffff"
      g.fillStyle = "#ffffff"
      g.beginPath()
      g.arc(s.hover.x, s.hover.y, r + 0.5, 0, Math.PI * 2)
      g.fill()
      g.beginPath()
      g.arc(s.hover.x, s.hover.y, r + 3, 0, Math.PI * 2)
      g.stroke()
    }
    g.lineWidth = 1
  }

  const size = (cssHeight: number) => {
    const s = live.current
    const cv = canvas.current
    if (!s || !cv || !s.width) return
    const dpr = Math.min(2, devicePixelRatio || 1)
    cv.width = Math.round(s.width * dpr)
    cv.height = Math.round(cssHeight * dpr)
    cv.style.height = `${cssHeight}px`
    s.drawn = cssHeight
    paint()
  }

  const go = (p: Plan, index: number, time: number) => {
    const s = live.current
    if (!s) return
    cancelAnimationFrame(s.raf)
    const to = target(p, index)
    const toRow = Float32Array.from(p.rowY)
    s.fromY = s.y.slice()
    s.fromA = s.a.slice()
    s.fromRow = s.rowY.slice()
    const before = s.plan.height
    s.plan = p
    size(Math.max(before, p.height))
    const t0 = performance.now()
    const step = (now: number) => {
      const t = time > 0 ? Math.min(1, (now - t0) / time) : 1
      const e = easeOut(t)
      s.e = e
      for (let i = 0; i < s.y.length; i++) {
        s.y[i] = s.fromY[i] + (to.y[i] - s.fromY[i]) * e
        s.a[i] = s.fromA[i] + (to.a[i] - s.fromA[i]) * e
      }
      for (let i = 0; i < s.rowY.length; i++) s.rowY[i] = s.fromRow[i] + (toRow[i] - s.fromRow[i]) * e
      if (t < 1) {
        paint()
        s.raf = requestAnimationFrame(step)
      } else {
        s.was = { index, segY: p.segY }
        size(p.height)
      }
    }
    if (time > 0) s.raf = requestAnimationFrame(step)
    else step(t0)
  }

  // set up: measure, start with the dots unlit, and let them come up once
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const p = plan(model, openRef.current, expandRef.current)
    const first = target(p, openRef.current)
    const s = {
      y: first.y,
      a: new Float32Array(first.a.length),
      rowY: Float32Array.from(p.rowY),
      fromY: first.y,
      fromA: first.a,
      fromRow: Float32Array.from(p.rowY),
      plan: p,
      was: { index: openRef.current, segY: p.segY },
      e: 1,
      raf: 0,
      width: 0,
      hover: null as Hover | null,
      hoverRow: -1,
      drawn: p.height,
    }
    live.current = s
    setHeight(p.height)
    const ro = new ResizeObserver(() => {
      const w = Math.floor(el.clientWidth)
      if (!w || w === s.width) return
      s.width = w
      size(s.drawn)
    })
    ro.observe(el)
    s.width = Math.floor(el.clientWidth)
    size(p.height)
    void document.fonts?.ready.then(paint)
    go(p, openRef.current, still() ? 0 : 520)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(s.raf)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model])

  // a sector opens or closes, or the search changes
  const firstRun = useRef(true)
  useLayoutEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    const s = live.current
    if (!s) return
    s.hover = null
    setTip(null)
    const p = plan(model, openIndex, expand)
    const before = s.plan.height
    const time = still() ? 0 : TIME
    setHeight(p.height)
    // the block below takes its new place at once and slides there from the old one
    const el = below.current
    if (el && time > 0 && before !== p.height) {
      el.style.transition = "none"
      el.style.transform = `translateY(${before - p.height}px)`
      void el.offsetHeight
      el.style.transition = `transform ${time}ms ${CURVE}`
      el.style.transform = "translateY(0)"
    }
    go(p, openIndex, time)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openIndex, search, model, expand])

  const rowAt = (y: number) => {
    const s = live.current
    if (!s) return -1
    for (let i = 0; i < s.rowY.length; i++) if (Math.abs(y - s.rowY[i]) <= ROW / 2) return i
    return -1
  }
  const dotAt = (px: number, py: number): Hover | null => {
    const s = live.current
    if (!s) return null
    let best: Hover | null = null
    let bestD = 9
    model.dots.forEach((d, i) => {
      if (s.a[i] < 0.15) return
      const x = X(d.ret, s.width)
      const dist = Math.hypot(px - x, py - s.y[i])
      if (dist < bestD) {
        bestD = dist
        best = { x, y: s.y[i], dot: d }
      }
    })
    return best
  }
  const local = (e: React.PointerEvent | React.MouseEvent) => {
    const rect = canvas.current!.getBoundingClientRect()
    return [e.clientX - rect.left, e.clientY - rect.top]
  }
  const onMove = (e: React.PointerEvent) => {
    const s = live.current
    if (!s) return
    const [px, py] = local(e)
    touch.current = e.pointerType === "touch"
    const hit = dotAt(px, py)
    const row = rowAt(py)
    if (hit?.dot === s.hover?.dot && row === s.hoverRow) return
    s.hover = hit
    s.hoverRow = row
    setTip(hit)
    canvas.current!.style.cursor = row >= 0 ? "pointer" : "default"
    paint()
  }
  const onLeave = () => {
    const s = live.current
    if (!s) return
    s.hover = null
    s.hoverRow = -1
    setTip(null)
    paint()
  }
  const onClick = (e: React.MouseEvent) => {
    const [, py] = local(e)
    const row = rowAt(py)
    if (row < 0) return
    if (touch.current && live.current?.hover) return // a tap on a company shows its card; a tap on the row opens it
    onOpen(row === openRef.current ? null : model.sectors[row].slug)
  }

  useEffect(() => {
    if (tip) setShown(tip)
  }, [tip])
  // the rings arrive with the app's own list, which loads separately
  useEffect(() => {
    paint()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ours])

  return (
    <div data-testid="returns-field" data-open={open ?? ""}>
      <div ref={box} className="relative" style={{ height }}>
        <canvas ref={canvas} role="img" aria-label="Every listed comparable by six month return, one row per sector. The same data is in the tables below." className="absolute top-0 left-0 w-full touch-pan-y" onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={onLeave} onClick={onClick} />
        {shown && (
          <div aria-hidden="true" className="pointer-events-none absolute z-20 w-max max-w-[250px] -translate-x-1/2 -translate-y-full rounded-lg border border-[var(--line)] bg-[#0e0f12] px-3 py-2 text-xs shadow-xl transition-opacity duration-150 ease-out" style={{ left: Math.max(110, Math.min((live.current?.width ?? 800) - 110, shown.x)), top: shown.y - 12, opacity: tip ? 1 : 0 }} data-testid="field-tip">
            <p className="font-medium text-white">{shown.dot.name}</p>
            <div className="mt-1.5 space-y-1 tabular-nums">
              <p className="flex justify-between gap-5 text-muted-foreground">
                <span>{shown.dot.ticker}, six month return</span>
                <span className="text-[#e3e6ec]">{signedPct(shown.dot.ret)}</span>
              </p>
              {shown.dot.mcap !== null && (
                <p className="flex justify-between gap-5 text-muted-foreground">
                  <span>Market cap</span>
                  <span className="text-[#e3e6ec]">{usdB(shown.dot.mcap)}</span>
                </p>
              )}
              <p className="text-muted-foreground">
                {model.sectors[shown.dot.sector].segs[shown.dot.seg]}
                {isOurs(shown.dot) ? ". Also scored by this app from its 10-K." : ""}
              </p>
            </div>
          </div>
        )}
      </div>
      <div ref={below} className="relative z-10 bg-black motion-reduce:transform-none!">
        {children}
      </div>
    </div>
  )
}

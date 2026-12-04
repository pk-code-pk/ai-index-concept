import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react"
import { XIcon } from "lucide-react"
import { QUAD_COLOR } from "@/components/site/chart/quadrants"
import { QUADRANTS, quadrantOf, type QuadCounts, type Quadrant, type ScoredCompany } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// The durability and opportunity map, for any set of companies from a handful to the whole index.
//
// Durability is published in steps of 2 and opportunity in steps of 2.5, so 5,947 companies sit on only 690
// distinct positions. Drawing one dot per company would stack dozens of dots on the same pixel. Instead each
// position is one dot on a canvas, sized and brightened by how many companies share it. On a narrow screen
// neighbouring durability steps are merged (4 or 6 points a dot, lined up on the median so no dot ever
// straddles two quadrants), which keeps the dots apart on a phone.
//
// Hover finds the nearest dot, so the pointer never has to land on a 3px mark. The card is placed at the dot and
// only its opacity is animated: it never travels in from somewhere else.

export type MapItem = { slug: string; name: string; sub?: string }
/** One (durability, opportunity) position. `items` are the companies there; leave it out when only counts are known. */
export type MapCell = { d: number; o: number; count: number; items?: MapItem[] }
export type MapColor = "quadrant" | "score" | "plain"
export type MapMark = { d: number; o: number; label: string }
/**
 * A part of the map to pick out. Dots that pass `lit` stay bright and the rest fade back where they are.
 * `lines` strengthens the two median lines, `curve` draws the line of one AI score (every point where the square
 * root of durability times opportunity equals it). A new `key` means a new spotlight.
 */
export type MapSpot = { key: string; lit?: (d: number, o: number) => boolean; lines?: boolean; curve?: number }

/** Groups scored companies by position, keeping their names for the hover card. Input order is kept inside a position. */
export function cellsOf(companies: ScoredCompany[]): MapCell[] {
  const map = new Map<number, MapCell>()
  for (const c of companies) {
    const key = c.d * 1000 + c.o * 10
    let cell = map.get(key)
    if (!cell) map.set(key, (cell = { d: c.d, o: c.o, count: 0, items: [] }))
    cell.count++
    cell.items!.push({ slug: c.slug, name: c.name, sub: c.firm.name })
  }
  return [...map.values()]
}
/** The `cells` series of stats.json as map cells (counts only, no names). */
export const cellsOfStats = (cells: [d: number, o: number, count: number][]): MapCell[] => cells.map(([d, o, count]) => ({ d, o, count }))

type Props = {
  /** The companies in view, grouped by position. null while loading. */
  cells: MapCell[] | null
  /** Drawn faint behind the cells for context, for example the whole index behind one firm. */
  backdrop?: MapCell[] | null
  medD: number
  medO: number
  color?: MapColor
  /** Counts shown beside the four corner labels, in QUADRANTS order. */
  counts?: QuadCounts | null
  /** One position to call out with a ring and a name. */
  mark?: MapMark | null
  /** Picks out part of the map, with a short fade. Used by the hub's scroll story. */
  spot?: MapSpot | null
  /** Set false to drop the key under the plot when the surrounding text already explains it. */
  legend?: boolean
  /** Told which companies are under the pointer (or pinned), and null when none: lets a table light the same rows. */
  onActive?: (items: MapItem[] | null) => void
  /** Makes dots open a company: one company goes straight there, several open a list to pick from. */
  itemHref?: (slug: string) => string
  noun?: [one: string, many: string]
  /** Height of the plot. Default is 400px on phones, 600px on desktop. */
  plotClassName?: string
  className?: string
  testId?: string
}

type Dot = { d0: number; d1: number; o: number; x: number; y: number; r: number; t: number; count: number; items?: MapItem[]; quadrant: Quadrant; score: number }

const D_GRAIN = 2 // durability moves in steps of 2 (five ratings of 1 to 10, doubled)
const O_GRAIN = 2.5 // opportunity moves in steps of 2.5 (four ratings of 1 to 10, times 2.5)
const TAU = Math.PI * 2
const TICKS = [0, 25, 50, 75, 100]
const MUTED = "#8d95a5"
const CARD_W = 256
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

// one blue from deep to pale: a higher AI score is a brighter dot
const RAMP: [number, number, number][] = [
  [30, 44, 82],
  [77, 141, 255],
  [220, 232, 255],
]
export const SCORE_RAMP_RANGE: [number, number] = [25, 80]
function scoreColor(score: number): string {
  const t = clamp((score - SCORE_RAMP_RANGE[0]) / (SCORE_RAMP_RANGE[1] - SCORE_RAMP_RANGE[0]), 0, 1) * 2
  const i = t >= 1 ? 1 : 0
  const [a, b] = [RAMP[i], RAMP[i + 1]]
  const f = t - i
  return `rgb(${Math.round(lerp(a[0], b[0], f))},${Math.round(lerp(a[1], b[1], f))},${Math.round(lerp(a[2], b[2], f))})`
}
export const SCORE_RAMP_CSS = `linear-gradient(to right, rgb(${RAMP[0].join(",")}), rgb(${RAMP[1].join(",")}), rgb(${RAMP[2].join(",")}))`

function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setBox((b) => (b && b.w === width && b.h === height ? b : { w: width, h: height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, box }
}

/** Merges positions into durability bins `step` points wide. Bins start on the median, so a bin is always in one quadrant. */
function binCells(cells: MapCell[], step: number, anchor: number): { d0: number; d1: number; o: number; count: number; items?: MapItem[] }[] {
  if (step <= D_GRAIN) return cells.map((c) => ({ d0: c.d, d1: c.d, o: c.o, count: c.count, items: c.items }))
  const map = new Map<number, { d0: number; d1: number; o: number; count: number; items?: MapItem[] }>()
  for (const c of cells) {
    const start = anchor + Math.floor((c.d - anchor) / step) * step
    const key = start * 1000 + c.o * 10
    let bin = map.get(key)
    if (!bin) map.set(key, (bin = { d0: Math.max(0, start), d1: Math.min(100, start + step - D_GRAIN), o: c.o, count: 0, items: c.items ? [] : undefined }))
    bin.count += c.count
    if (c.items && bin.items) bin.items.push(...c.items)
  }
  return [...map.values()]
}

export const QuadrantMap = memo(function QuadrantMap({ cells, backdrop, medD, medO, color = "quadrant", counts, mark, spot, legend = true, onActive, itemHref, noun = ["company", "companies"], plotClassName, className, testId = "quadrant-map" }: Props) {
  const { ref, box } = useBox<HTMLDivElement>()
  const canvas = useRef<HTMLCanvasElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const touch = useRef(false)
  // spotlight state: how lit each dot is now, and how strong the median lines and the score curve are
  const glow = useRef<{ cur: Float32Array; from: Float32Array; to: Float32Array; k: [lines: number, curve: number]; kFrom: [number, number]; kTo: [number, number]; curve: number; raf: number } | null>(null)
  const [hover, setHover] = useState<Dot | null>(null)
  const [pin, setPin] = useState<Dot | null>(null)
  // the last dot shown and whether it was pinned, kept so the card fades out with the text it had
  const [shown, setShown] = useState<{ dot: Dot; pinned: boolean } | null>(null)

  const W = box?.w ?? 0
  const H = box?.h ?? 0
  const narrow = W > 0 && W < 520
  const compact = W > 0 && W < 760 // too small to write the median labels inside the plot
  const m = { l: narrow ? 40 : 44, r: 8, t: 8, b: narrow ? 36 : 40 }
  const pw = Math.max(0, W - m.l - m.r)
  const ph = Math.max(0, H - m.t - m.b)
  const sx = (d: number) => m.l + (d / 100) * pw
  const sy = (o: number) => m.t + (1 - o / 100) * ph
  const pitch = (pw / 100) * D_GRAIN // pixels between neighbouring durability steps
  const step = D_GRAIN * (pitch >= 7 ? 1 : pitch >= 4 ? 2 : 3)
  const anchor = Math.ceil(medD)

  const layout = useMemo(() => {
    if (!cells || !pw || !ph) return { dots: [] as Dot[], back: [] as { x: number; y: number }[], max: 1, rMin: 1.5 }
    const bins = binCells(cells, step, anchor)
    const max = bins.reduce((mx, b) => Math.max(mx, b.count), 1)
    const scale = Math.max(max, 6) // a sparse set (one firm) still gets dots big enough to hit
    const rMax = clamp(Math.min((pw / 100) * step, (ph / 100) * O_GRAIN) / 2, 2.5, 7)
    const rMin = Math.max(1.4, rMax * 0.34)
    const dots = bins
      .map((b): Dot => {
        const dc = (b.d0 + b.d1) / 2
        const t = Math.sqrt(b.count / scale)
        return { ...b, x: m.l + (dc / 100) * pw, y: m.t + (1 - b.o / 100) * ph, r: lerp(rMin, rMax, Math.min(1, t)), t: Math.min(1, t), quadrant: quadrantOf(b.d0, b.o, { medD, medO }), score: Math.sqrt(dc * b.o) }
      })
      .sort((a, b) => b.count - a.count)
    const back = backdrop ? binCells(backdrop, step, anchor).map((b) => ({ x: m.l + ((b.d0 + b.d1) / 2 / 100) * pw, y: m.t + (1 - b.o / 100) * ph })) : []
    return { dots, back, max, rMin }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells, backdrop, pw, ph, step, anchor, medD, medO, m.l])
  const { dots } = layout

  // a new set of dots (filter, resize) drops whatever was hovered or pinned
  useEffect(() => {
    setHover(null)
    setPin(null)
  }, [dots])

  const paint = useCallback(() => {
    const el = canvas.current
    const g = glow.current
    if (!el || !W || !H) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr)) {
      el.width = Math.round(W * dpr)
      el.height = Math.round(H * dpr)
    }
    const ctx = el.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    // grid
    ctx.lineWidth = 1
    ctx.strokeStyle = "rgba(255,255,255,0.055)"
    ctx.beginPath()
    for (const v of TICKS) {
      const x = Math.round(m.l + (v / 100) * pw) + 0.5
      const y = Math.round(m.t + (1 - v / 100) * ph) + 0.5
      ctx.moveTo(x, m.t)
      ctx.lineTo(x, m.t + ph)
      ctx.moveTo(m.l, y)
      ctx.lineTo(m.l + pw, y)
    }
    ctx.stroke()
    // the rest of the index, as a faint field behind the set in view
    if (layout.back.length) {
      ctx.fillStyle = "rgba(255,255,255,0.13)"
      ctx.beginPath()
      for (const b of layout.back) {
        ctx.moveTo(b.x + layout.rMin, b.y)
        ctx.arc(b.x, b.y, layout.rMin, 0, TAU)
      }
      ctx.fill()
    }
    dots.forEach((dot, i) => {
      ctx.globalAlpha = lerp(0.55, 1, dot.t) * (g && g.cur.length === dots.length ? g.cur[i] : 1)
      ctx.fillStyle = color === "quadrant" ? QUAD_COLOR[dot.quadrant] : color === "score" ? scoreColor(dot.score) : "#ffffff"
      ctx.beginPath()
      ctx.arc(dot.x, dot.y, dot.r, 0, TAU)
      ctx.fill()
    })
    ctx.globalAlpha = 1
    // median lines, over the dots so the split stays readable in the dense middle
    const strong = g?.k[0] ?? 0
    ctx.strokeStyle = `rgba(255,255,255,${0.42 + 0.5 * strong})`
    ctx.lineWidth = 1 + 0.5 * strong
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    const mx = Math.round(m.l + (medD / 100) * pw) + 0.5
    const my = Math.round(m.t + (1 - medO / 100) * ph) + 0.5
    ctx.moveTo(mx, m.t)
    ctx.lineTo(mx, m.t + ph)
    ctx.moveTo(m.l, my)
    ctx.lineTo(m.l + pw, my)
    ctx.stroke()
    ctx.setLineDash([])
    // the line of one AI score: every point where the two scores multiply to the same product
    if (g && g.k[1] > 0.01 && g.curve) {
      ctx.strokeStyle = `rgba(255,255,255,${0.85 * g.k[1]})`
      ctx.lineWidth = 1.25
      ctx.beginPath()
      const product = g.curve * g.curve
      for (let d = product / 100; d <= 100.001; d += 0.5) {
        const x = m.l + (d / 100) * pw
        const y = m.t + (1 - product / d / 100) * ph
        if (d === product / 100) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, color, W, H, medD, medO])

  // paint on every change of data or size, and fade to a new spotlight where the dots are
  useLayoutEffect(() => {
    const n = dots.length
    let g = glow.current
    const fresh = !g || g.cur.length !== n
    if (!g || fresh) g = glow.current = { cur: new Float32Array(n).fill(1), from: new Float32Array(n), to: new Float32Array(n), k: [0, 0], kFrom: [0, 0], kTo: [0, 0], curve: 0, raf: 0 }
    for (let i = 0; i < n; i++) g.to[i] = !spot?.lit || spot.lit(dots[i].d0, dots[i].o) ? 1 : 0.13
    g.kTo = [spot?.lines ? 1 : 0, spot?.curve ? 1 : 0]
    if (spot?.curve) g.curve = spot.curve
    cancelAnimationFrame(g.raf)
    const still = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
    if (fresh || still) {
      g.cur.set(g.to)
      g.k = [...g.kTo]
      paint()
      return
    }
    g.from.set(g.cur)
    g.kFrom = [...g.k]
    const t0 = performance.now()
    const state = g
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / 380)
      const e = 1 - (1 - t) ** 3
      for (let i = 0; i < n; i++) state.cur[i] = state.from[i] + (state.to[i] - state.from[i]) * e
      state.k = [state.kFrom[0] + (state.kTo[0] - state.kFrom[0]) * e, state.kFrom[1] + (state.kTo[1] - state.kFrom[1]) * e]
      paint()
      if (t < 1) state.raf = requestAnimationFrame(tick)
    }
    paint()
    state.raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(state.raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dots, paint, spot?.key])

  const nearest = (e: { clientX: number; clientY: number }, reach: number): Dot | null => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return null
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    let best: Dot | null = null
    let bestD = Infinity
    for (const dot of dots) {
      const dist = Math.hypot(dot.x - px, dot.y - py) - dot.r
      if (dist < reach && dist < bestD) {
        best = dot
        bestD = dist
      }
    }
    return best
  }

  const active = pin ?? hover
  useEffect(() => {
    if (active) setShown({ dot: active, pinned: active === pin })
  }, [active, pin])
  const tip = shown?.dot ?? null
  useEffect(() => {
    onActive?.(active?.items ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  // a pinned list closes on Escape or a press anywhere outside the map
  useEffect(() => {
    if (!pin) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPin(null)
    const onDown = (e: globalThis.PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setPin(null)
    }
    addEventListener("keydown", onKey)
    addEventListener("pointerdown", onDown)
    return () => {
      removeEventListener("keydown", onKey)
      removeEventListener("pointerdown", onDown)
    }
  }, [pin, ref])

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || pin) return
    const next = nearest(e, 14)
    setHover((cur) => (cur === next ? cur : next))
  }
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (card.current?.contains(e.target as Node)) return
    const dot = nearest(e, touch.current ? 22 : 14)
    if (!dot || dot === pin) return setPin(null)
    const only = dot.items?.length === 1 ? dot.items[0] : null
    if (itemHref && only && !touch.current) {
      const to = itemHref(only.slug)
      if (e.metaKey || e.ctrlKey) window.open(to, "_blank", "noopener")
      else location.hash = to
      return
    }
    // several companies on one dot, or a finger with no hover: hold the card open so a name can be picked
    if (itemHref && dot.items?.length) {
      setHover(null)
      setPin(dot)
    } else if (touch.current) setPin(dot)
  }

  const pinned = shown?.pinned ?? false
  const many = (tip?.count ?? 0) > 1
  const dText = tip ? (tip.d0 === tip.d1 ? String(tip.d0) : `${tip.d0} to ${tip.d1}`) : ""
  // above the dot when there is room, otherwise under it; kept inside the plot sideways
  const cardW = Math.min(CARD_W, Math.max(180, W - 8))
  const cardLeft = tip ? clamp(tip.x - cardW / 2, 4, Math.max(4, W - cardW - 4)) : 0
  const roomAbove = tip ? tip.y - tip.r - 12 : 0
  const below = tip ? roomAbove < (pinned ? Math.min(330, 124 + (tip.items?.length ?? 0) * 44) : 136) : false
  const cardStyle = tip ? (below ? { left: cardLeft, top: tip.y + tip.r + 10 } : { left: cardLeft, bottom: H - tip.y + tip.r + 10 }) : { left: 0, top: 0 }

  const total = cells?.reduce((n, c) => n + c.count, 0) ?? 0
  const corner = (q: Quadrant) => (
    <span className="flex items-baseline gap-1.5 text-[12px] leading-none sm:text-[13px]">
      <span className="font-medium text-white/80">{q}</span>
      {counts && <span className="text-muted-foreground tabular-nums">{counts[QUADRANTS.indexOf(q)].toLocaleString("en-US")}</span>}
    </span>
  )
  const markAt = mark && W ? { x: sx(mark.d), y: sy(mark.o) } : null

  return (
    <div className={cn("min-w-0", className)} data-testid={testId} data-step={step} data-dots={dots.length}>
      <div
        ref={ref}
        role="img"
        aria-label={cells ? `Map of ${total.toLocaleString("en-US")} ${total === 1 ? noun[0] : noun[1]} by durability, left to right, and opportunity, bottom to top. Index medians are ${medD} and ${medO}.` : `Loading ${noun[1]}`}
        onPointerDown={(e) => (touch.current = e.pointerType === "touch")}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        onClick={onClick}
        className={cn("relative w-full touch-pan-y select-none", active && (itemHref || touch.current) ? "cursor-pointer" : "cursor-default", plotClassName ?? "h-[400px] sm:h-[520px] lg:h-[600px]")}
      >
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        {W > 0 && (
          <svg aria-hidden="true" width={W} height={H} className="pointer-events-none absolute inset-0 overflow-visible">
            {TICKS.map((v) => (
              <g key={v} fill={MUTED} fontSize={12} className="tabular-nums">
                <text x={sx(v)} y={m.t + ph + 18} textAnchor={v === 0 ? "start" : v === 100 ? "end" : "middle"}>
                  {v}
                </text>
                {/* on a phone the 50 tick gives way to the median, which is labelled on the axis there */}
                {!(compact && v === 50) && (
                  <text x={m.l - 8} y={sy(v)} textAnchor="end" dominantBaseline={v === 0 ? "auto" : v === 100 ? "hanging" : "middle"}>
                    {v}
                  </text>
                )}
              </g>
            ))}
            <text x={m.l + pw / 2} y={H - 2} textAnchor="middle" fill={MUTED} fontSize={12}>
              Durability
            </text>
            <text transform={`translate(${narrow ? 8 : 11} ${m.t + ph * (narrow ? 0.72 : 0.5)}) rotate(-90)`} textAnchor="middle" fill={MUTED} fontSize={12}>
              Opportunity
            </text>
            {compact ? (
              // no room inside a small plot without covering dots: the medians are named on the axes instead
              <g fill="#ffffff" fontSize={12} className="tabular-nums" data-testid="map-median-ticks">
                <text x={sx(medD)} y={m.t + ph + 18} textAnchor="middle">
                  {medD}
                </text>
                <text x={m.l - 8} y={sy(medO)} textAnchor="end" dominantBaseline="middle">
                  {medO}
                </text>
              </g>
            ) : (
              <g fill="#c9cfda" fontSize={12} className="tabular-nums">
                <text x={sx(medD) - 7} y={m.t + ph - 9} textAnchor="end">
                  Median durability {medD}
                </text>
                <text x={m.l + 8} y={sy(medO) - 8}>
                  Median opportunity {medO}
                </text>
              </g>
            )}
            {spot?.curve && (
              <text x={sx(100) - 8} y={sy((spot.curve * spot.curve) / 100) - 9} textAnchor="end" fill="#ffffff" fontSize={12} className="tabular-nums motion-safe:[animation:screen-in_380ms_ease-out_both]" data-testid="map-curve-label">
                AI score {spot.curve}
              </text>
            )}
            {active && <circle cx={active.x} cy={active.y} r={active.r + 3.5} fill="none" stroke="#ffffff" strokeWidth={1.5} data-testid="map-ring" />}
            {markAt && (
              <g data-testid="map-mark">
                <circle cx={markAt.x} cy={markAt.y} r={9.5} fill="none" stroke="#ffffff" strokeWidth={1.5} />
                <circle cx={markAt.x} cy={markAt.y} r={4.5} fill="#ffffff" stroke="#000000" strokeWidth={2} />
              </g>
            )}
          </svg>
        )}
        {W > 0 && (
          <>
            <div className="pointer-events-none absolute" style={{ left: m.l + 10, top: m.t + 10 }}>
              {corner("Hail Mary")}
            </div>
            <div className="pointer-events-none absolute" style={{ right: m.r + 10, top: m.t + 10 }}>
              {corner("Star")}
            </div>
            <div className="pointer-events-none absolute" style={{ left: m.l + 10, bottom: m.b + 10 }}>
              {corner("Cooked")}
            </div>
            <div className="pointer-events-none absolute" style={{ right: m.r + 10, bottom: m.b + 10 }}>
              {corner("Fortress")}
            </div>
          </>
        )}
        {markAt && mark && (
          <div
            className="pointer-events-none absolute max-w-[200px] truncate rounded-md border border-[var(--line)] bg-[#0e0f12] px-2 py-1 text-xs font-medium text-white"
            style={markAt.x > W - 220 ? { right: W - markAt.x + 16, top: markAt.y - 13 } : { left: markAt.x + 16, top: markAt.y - 13 }}
            data-testid="map-mark-label"
          >
            {mark.label}
          </div>
        )}
        {cells === null && <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">Loading {noun[1]}</p>}
        {cells !== null && cells.length === 0 && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center px-10 text-center text-sm text-muted-foreground" data-testid="map-empty">
            No scored {noun[1]} match these filters
          </p>
        )}
        <div
          ref={card}
          role={pin ? "dialog" : undefined}
          aria-label={pin ? `${noun[1]} at this position` : undefined}
          aria-hidden={!active}
          data-testid="map-card"
          data-open={active ? "true" : "false"}
          className={cn("absolute z-20 rounded-lg border border-[var(--line)] bg-[#0e0f12] text-xs shadow-xl transition-opacity duration-150 ease-out motion-reduce:transition-none", active ? "opacity-100" : "opacity-0", pin ? "pointer-events-auto cursor-default" : "pointer-events-none")}
          style={{ ...cardStyle, width: cardW }}
        >
          {tip && (
            <>
              <div className="px-3 pt-2.5 pb-2">
                {tip.items && !pinned && (
                  <p className="truncate text-[13px] font-medium text-white">
                    {tip.items[0].name}
                    {many && <span className="font-normal text-muted-foreground"> and {(tip.count - 1).toLocaleString("en-US")} more</span>}
                  </p>
                )}
                {(!tip.items || pinned) && (
                  <p className="pr-6 text-[13px] font-medium text-white tabular-nums">
                    {tip.count.toLocaleString("en-US")} {tip.count === 1 ? noun[0] : noun[1]}
                    {tip.items ? " here" : ""}
                  </p>
                )}
                {tip.items && !many && !pinned && tip.items[0].sub && <p className="truncate text-muted-foreground">{tip.items[0].sub}</p>}
                <div className="mt-2.5 grid grid-cols-3 gap-2 tabular-nums">
                  {[
                    ["Durability", dText],
                    ["Opportunity", String(tip.o)],
                    ["AI score", tip.d0 === tip.d1 ? Math.sqrt(tip.d0 * tip.o).toFixed(1) : `${Math.sqrt(tip.d0 * tip.o).toFixed(0)} to ${Math.sqrt(tip.d1 * tip.o).toFixed(0)}`],
                  ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <span className="block truncate text-[13px] text-white">{v}</span>
                      <span className="mt-0.5 block text-[11px] text-muted-foreground">{k}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2.5 flex items-center gap-1.5 text-[#c9cfda]">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: QUAD_COLOR[tip.quadrant] }} />
                  {tip.quadrant}
                  {itemHref && tip.items && !pinned && <span className="ml-auto text-muted-foreground">{many ? "Click to list them" : "Click to open"}</span>}
                </p>
              </div>
              {pinned && tip.items && itemHref && (
                <>
                  <button type="button" onClick={() => setPin(null)} aria-label="Close" data-testid="map-card-close" className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring">
                    <XIcon className="size-3.5" />
                  </button>
                  <ul className="max-h-[200px] overflow-y-auto border-t border-[var(--hairline)] p-1" data-testid="map-card-list">
                    {tip.items.map((it) => (
                      <li key={it.slug}>
                        <a href={itemHref(it.slug)} className="block rounded-md px-2 py-1.5 outline-none hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-ring">
                          <span className="block truncate text-[13px] text-white">{it.name}</span>
                          {it.sub && <span className="block truncate text-muted-foreground">{it.sub}</span>}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      </div>
      {legend && <MapLegend max={layout.max} step={step} color={color} backdrop={!!backdrop?.length} noun={noun} medD={medD} medO={medO} />}
    </div>
  )
})

function MapLegend({ max, step, color, backdrop, noun, medD, medO }: { max: number; step: number; color: MapColor; backdrop: boolean; noun: [string, string]; medD: number; medO: number }) {
  return (
    <ul className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground" data-testid="map-legend">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-white/60" />
          <span className="size-3 rounded-full bg-white/90" />
        </span>
        <span className="tabular-nums">{max > 1 ? `One dot per position, larger where more ${noun[1]} share it (up to ${max.toLocaleString("en-US")})` : `One dot per ${noun[0]}`}</span>
      </li>
      {color === "score" && (
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-2 w-14 rounded-full" style={{ background: SCORE_RAMP_CSS }} />
          <span className="tabular-nums">
            AI score, {SCORE_RAMP_RANGE[0]} or lower to {SCORE_RAMP_RANGE[1]} or higher
          </span>
        </li>
      )}
      {backdrop && (
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-white/25" />
          Rest of the index
        </li>
      )}
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-px w-4 border-t border-dashed border-white/50" />
        <span className="tabular-nums">
          Index medians ({medD} durability, {medO} opportunity)
        </span>
      </li>
      {step > D_GRAIN && <li className="tabular-nums">At this width each dot merges {step / D_GRAIN} neighboring durability values</li>}
    </ul>
  )
}

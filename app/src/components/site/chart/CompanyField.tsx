import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react"
import { ArrowRightIcon } from "lucide-react"
import { QUAD_COLOR } from "@/components/site/chart/quadrants"
import { QUADRANTS, type Quadrant, type ScoredCompany } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// Every scored company as one dot on a canvas, and the dots stay the same dots whatever the view. Changing the
// arrangement (the durability and opportunity map, grouped by sector, grouped by firm, stacked by AI score) moves
// each company from where it was to where it belongs, so the motion is the regrouping itself. Filters never remove
// a dot: they light the matching companies and dim the rest in place.
//
// One requestAnimationFrame loop runs only while dots are travelling or fading and stops when they land. Each
// frame draws about twenty batched paths. Hover finds the nearest dot, shows its card at the dot and links the
// other holdings of the same firm on a second canvas, so the field itself is not redrawn while the pointer moves.

export type FieldLayout = "map" | "sector" | "firm" | "score"
export type FieldGroup = { key: string; title: string; sub: string; href?: string }

type Props = {
  /** Every scored company, in a stable order. null while loading. */
  companies: ScoredCompany[] | null
  layout: FieldLayout
  /** Which companies are lit. Omit to light all. */
  isLit?: ((c: ScoredCompany) => boolean) | null
  medD: number
  medO: number
  medScore: number
  /** Group headings for the sector and firm arrangements, in the order the groups should read. A company's group is `groupOf`. */
  sectors: FieldGroup[]
  firms: FieldGroup[]
  /** Slug of one company to call out with a ring and its name. */
  markSlug?: string
  itemHref: (slug: string) => string
  className?: string
}

type Label = { x: number; y: number; w: number; title: string; sub: string; href?: string }
type Deco = { layout: FieldLayout; labels: Label[]; ml: number; mt: number; pw: number; ph: number; binLo: number; binHi: number }
type Sim = {
  n: number
  fx: Float32Array
  fy: Float32Array
  tx: Float32Array
  ty: Float32Array
  cx: Float32Array
  cy: Float32Array
  delay: Float32Array
  wasLit: Uint8Array
  lit: Uint8Array
  lists: Int32Array[] // dot indexes by (was lit, is lit, quadrant), rebuilt when the lit set changes
  r0: number
  r1: number
  r: number
  t0: number
  a0: number
  raf: number
  moving: boolean
}

const TAU = Math.PI * 2
const GOLDEN = 2.399963229728653
const TRAVEL = 900
const STAGGER = 240
const FADE = 260
const LIT = 0.95
const DIM = 0.16
const MUTED = "#8d95a5"
const TICKS = [0, 25, 50, 75, 100]
/** Key of the catch-all group: companies whose own group is not in the list land here. */
export const OTHER = "__other"
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const easeOut = (t: number) => 1 - (1 - t) ** 3
const QI: Record<Quadrant, number> = { Star: 0, Fortress: 1, "Hail Mary": 2, Cooked: 3 }
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

/** A filled disc of n points (sunflower packing), sorted clockwise from twelve o'clock so a sorted group reads as wedges. */
function disc(n: number, c: number): [dx: number, dy: number][] {
  const pts: [number, number, number][] = []
  for (let k = 0; k < n; k++) {
    const rad = c * Math.sqrt(k + 0.5)
    const a = k * GOLDEN
    const dx = rad * Math.cos(a)
    const dy = rad * Math.sin(a)
    pts.push([dx, dy, (Math.atan2(dx, -dy) + TAU) % TAU])
  }
  pts.sort((p, q) => p[2] - q[2])
  return pts.map(([dx, dy]) => [dx, dy])
}

function place(companies: ScoredCompany[], layout: FieldLayout, W: number, H: number, groups: FieldGroup[], tx: Float32Array, ty: Float32Array): { r: number; deco: Deco } {
  const narrow = W < 520
  const byQuad = (a: number, b: number) => QI[companies[a].quadrant] - QI[companies[b].quadrant] || companies[b].score - companies[a].score
  if (layout === "map") {
    const m = { l: narrow ? 40 : 44, r: 8, t: 8, b: narrow ? 36 : 40 }
    const pw = W - m.l - m.r
    const ph = H - m.t - m.b
    const cells = new Map<number, number[]>()
    companies.forEach((c, i) => {
      const key = c.d * 1000 + c.o * 10
      const list = cells.get(key)
      if (list) list.push(i)
      else cells.set(key, [i])
    })
    let max = 1
    for (const list of cells.values()) max = Math.max(max, list.length)
    // the fullest position fills most of the gap to its neighbours (durability steps by 2, opportunity by 2.5)
    const limit = Math.min((pw / 100) * 2, (ph / 100) * 2.5) * 0.6
    const c = limit / Math.sqrt(max)
    for (const list of cells.values()) {
      const first = companies[list[0]]
      const x0 = m.l + (first.d / 100) * pw
      const y0 = m.t + (1 - first.o / 100) * ph
      for (let k = 0; k < list.length; k++) {
        const rad = c * Math.sqrt(k + 0.5)
        tx[list[k]] = x0 + rad * Math.cos(k * GOLDEN)
        ty[list[k]] = y0 + rad * Math.sin(k * GOLDEN)
      }
    }
    return { r: clamp(c * 0.8, 0.85, 1.6), deco: { layout, labels: [], ml: m.l, mt: m.t, pw, ph, binLo: 0, binHi: 0 } }
  }
  if (layout === "score") {
    const m = { l: 8, r: 8, t: 30, b: 34 }
    const pw = W - m.l - m.r
    const ph = H - m.t - m.b
    let lo = 100
    let hi = 0
    const bins = new Map<number, number[]>()
    companies.forEach((c, i) => {
      const b = Math.floor(c.score)
      lo = Math.min(lo, b)
      hi = Math.max(hi, b)
      const list = bins.get(b)
      if (list) list.push(i)
      else bins.set(b, [i])
    })
    lo -= 1
    hi += 1
    const binW = pw / (hi - lo + 1)
    let tallest = 1
    for (const list of bins.values()) tallest = Math.max(tallest, list.length)
    // the largest spacing at which the tallest column still fits the height
    let s = 4.6
    for (; s > 1.2; s -= 0.1) {
      const across = Math.max(1, Math.floor((binW - 1.5) / s))
      if (Math.ceil(tallest / across) * s <= ph) break
    }
    const across = Math.max(1, Math.floor((binW - 1.5) / s))
    for (const [b, list] of bins) {
      list.sort(byQuad)
      const left = m.l + (b - lo) * binW + (binW - across * s) / 2
      for (let k = 0; k < list.length; k++) {
        tx[list[k]] = left + ((k % across) + 0.5) * s
        ty[list[k]] = m.t + ph - (Math.floor(k / across) + 0.5) * s
      }
    }
    return { r: clamp(s * 0.38, 0.6, 1.7), deco: { layout, labels: [], ml: m.l, mt: m.t, pw, ph, binLo: lo, binHi: hi } }
  }
  // grouped: one disc per sector or firm, in reading order. A catch-all group (the long tail of firms) is laid out
  // as a flat band under the discs instead, so one huge disc does not shrink every other group.
  const key = (c: ScoredCompany) => (layout === "sector" ? (c.vertical?.slug ?? OTHER) : c.firm.slug)
  const slot = new Map(groups.map((g, i) => [g.key, i]))
  const members: number[][] = groups.map(() => [])
  const rest = slot.get(OTHER)
  companies.forEach((c, i) => {
    const at = slot.get(key(c)) ?? rest
    if (at !== undefined) members[at].push(i)
  })
  const { cols, bandH } = gridOf(W, groups)
  const inGrid = groups.length - (rest === undefined ? 0 : 1)
  const rows = Math.ceil(inGrid / cols)
  const cellW = W / cols
  const cellH = (H - bandH) / rows
  const labelH = 56
  const biggest = members.reduce((mx, list, g) => (g === rest ? mx : Math.max(mx, list.length)), 1)
  const R = Math.min(cellW, cellH - labelH) / 2 - 5
  const c = Math.min(R / Math.sqrt(biggest), 2.6)
  const reach = c * Math.sqrt(biggest) // radius of the largest disc: labels sit just under it
  const labels: Label[] = []
  let g = 0
  members.forEach((list, at) => {
    list.sort(byQuad)
    if (at === rest) {
      // column by column, so the quadrant order reads left to right like a proportion bar
      const room = bandH - 42 - 14
      let s = c * 1.77
      let down = Math.max(1, Math.floor(room / s))
      if (Math.ceil(list.length / down) * s > W - 16) {
        s = Math.sqrt(((W - 16) * room) / Math.max(1, list.length)) * 0.97
        down = Math.max(1, Math.floor(room / s))
      }
      const across = Math.ceil(list.length / down)
      const left = (W - across * s) / 2
      const top = H - bandH + 10
      for (let k = 0; k < list.length; k++) {
        tx[list[k]] = left + (Math.floor(k / down) + 0.5) * s
        ty[list[k]] = top + ((k % down) + 0.5) * s
      }
      labels.push({ x: 0, y: top + down * s + 8, w: W, title: groups[at].title, sub: groups[at].sub, href: groups[at].href })
      return
    }
    const x0 = ((g % cols) + 0.5) * cellW
    const top = Math.floor(g / cols) * cellH
    const y0 = top + (cellH - labelH) / 2
    const pts = disc(list.length, c)
    for (let k = 0; k < list.length; k++) {
      tx[list[k]] = x0 + pts[k][0]
      ty[list[k]] = y0 + pts[k][1]
    }
    labels.push({ x: (g % cols) * cellW, y: y0 + reach + 10, w: cellW, title: groups[at].title, sub: groups[at].sub, href: groups[at].href })
    g++
  })
  return { r: clamp(c * 0.78, 0.8, 1.7), deco: { layout, labels, ml: 0, mt: 0, pw: W, ph: H, binLo: 0, binHi: 0 } }
}

/** Columns of the group grid at a width, and the height kept for the catch-all band under it. */
function gridOf(W: number, groups: FieldGroup[]): { cols: number; rows: number; bandH: number } {
  const cols = W >= 900 ? 9 : W >= 600 ? 6 : 3
  const band = groups.some((x) => x.key === OTHER)
  return { cols, rows: Math.ceil((groups.length - (band ? 1 : 0)) / cols), bandH: band ? 130 : 0 }
}

function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setW(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, w }
}

export const CompanyField = memo(function CompanyField({ companies, layout, isLit, medD, medO, medScore, sectors, firms, markSlug, itemHref, className }: Props) {
  const { ref, w: W } = useBox<HTMLDivElement>()
  const base = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const sim = useRef<Sim | null>(null)
  const touch = useRef(false)
  const lastLayout = useRef<FieldLayout | null>(null)
  const changed = useRef(false) // true once the visitor has switched arrangement: labels then arrive after the dots
  const [deco, setDeco] = useState<Deco | null>(null)
  const [settled, setSettled] = useState(0) // bumps when the dots land, so the mark and hover read final positions
  const [hover, setHover] = useState(-1)
  const [pinned, setPinned] = useState(false)
  const [shown, setShown] = useState<{ i: number; x: number; y: number } | null>(null)

  const narrow = W > 0 && W < 520
  const groups = layout === "firm" ? firms : sectors
  const grouped = layout === "sector" || layout === "firm"
  // desktop keeps one height for every arrangement so nothing below the field moves; a phone needs room for 9 rows of groups
  const grid = gridOf(W, groups)
  const H = !W ? 0 : W >= 900 ? 620 : grouped ? grid.rows * (W >= 600 ? 150 : 118) + grid.bandH : narrow ? (layout === "score" ? 360 : 420) : 520

  const firmIndex = useMemo(() => {
    const map = new Map<string, number[]>()
    companies?.forEach((c, i) => {
      for (const f of [c.firm, ...c.co]) {
        const list = map.get(f.slug)
        if (list) list.push(i)
        else map.set(f.slug, [i])
      }
    })
    return map
  }, [companies])

  const draw = useCallback(
    (now: number) => {
      const s = sim.current
      const el = base.current
      if (!s || !el || !companies) return
      const ctx = el.getContext("2d")
      if (!ctx) return
      const dpr = el.width / (W || 1)
      const moveT = now - s.t0
      const fadeT = clamp((now - s.a0) / FADE, 0, 1)
      let moving = false
      if (s.moving) {
        for (let i = 0; i < s.n; i++) {
          const t = clamp((moveT - s.delay[i]) / TRAVEL, 0, 1)
          if (t < 1) moving = true
          const e = easeOut(t)
          s.cx[i] = s.fx[i] + (s.tx[i] - s.fx[i]) * e
          s.cy[i] = s.fy[i] + (s.ty[i] - s.fy[i]) * e
        }
        s.r = s.r0 + (s.r1 - s.r0) * easeOut(clamp(moveT / TRAVEL, 0, 1))
        s.moving = moving
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      // dim dots first, lit dots over them
      for (const pass of [0, 1]) {
        for (let li = 0; li < 16; li++) {
          const was = li >> 3
          const is = (li >> 2) & 1
          if (is !== pass) continue
          const list = s.lists[li]
          if (!list?.length) continue
          const from = was ? LIT : DIM
          const to = is ? LIT : DIM
          ctx.globalAlpha = from + (to - from) * fadeT
          ctx.fillStyle = QUAD_COLOR[QUADRANTS[li & 3]]
          ctx.beginPath()
          for (let k = 0; k < list.length; k++) {
            const i = list[k]
            ctx.moveTo(s.cx[i] + s.r, s.cy[i])
            ctx.arc(s.cx[i], s.cy[i], s.r, 0, TAU)
          }
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      if (moving || fadeT < 1) s.raf = requestAnimationFrame(draw)
      else {
        s.raf = 0
        setSettled((n) => n + 1)
      }
    },
    [companies, W, H],
  )

  // size the canvases, work out where every dot belongs in this arrangement and start the trip there
  useLayoutEffect(() => {
    if (!companies || !W || !H) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    for (const el of [base.current, over.current]) {
      if (el && (el.width !== Math.round(W * dpr) || el.height !== Math.round(H * dpr))) {
        el.width = Math.round(W * dpr)
        el.height = Math.round(H * dpr)
      }
    }
    const n = companies.length
    let s = sim.current
    const fresh = !s || s.n !== n
    if (!s || fresh) {
      const lit = new Uint8Array(n).fill(1)
      s = sim.current = { n, fx: new Float32Array(n), fy: new Float32Array(n), tx: new Float32Array(n), ty: new Float32Array(n), cx: new Float32Array(n), cy: new Float32Array(n), delay: new Float32Array(n), wasLit: lit, lit: lit.slice(), lists: [], r0: 1, r1: 1, r: 1, t0: 0, a0: -1e6, raf: 0, moving: false }
      for (let i = 0; i < n; i++) s.delay[i] = ((i * 0.6180339887) % 1) * STAGGER
    }
    const placed = place(companies, layout, W, H, groups, s.tx, s.ty)
    if (lastLayout.current && lastLayout.current !== layout) changed.current = true
    lastLayout.current = layout
    setDeco(placed.deco)
    setHover(-1)
    setPinned(false)
    const instant = fresh || reducedMotion()
    if (instant) {
      s.cx.set(s.tx)
      s.cy.set(s.ty)
      s.r = s.r1 = placed.r
      s.moving = false
    } else {
      s.fx.set(s.cx)
      s.fy.set(s.cy)
      s.r0 = s.r
      s.r1 = placed.r
      s.t0 = performance.now()
      s.moving = true
    }
    cancelAnimationFrame(s.raf)
    s.raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(sim.current?.raf ?? 0)
  }, [companies, layout, W, H, groups, draw])

  // the lit set: dots fade between lit and dim where they are
  useLayoutEffect(() => {
    const s = sim.current
    if (!s || !companies) return
    s.wasLit = s.lit
    s.lit = new Uint8Array(s.n)
    for (let i = 0; i < s.n; i++) s.lit[i] = !isLit || isLit(companies[i]) ? 1 : 0
    const buckets: number[][] = Array.from({ length: 16 }, () => [])
    for (let i = 0; i < s.n; i++) buckets[(s.wasLit[i] << 3) | (s.lit[i] << 2) | QI[companies[i].quadrant]].push(i)
    s.lists = buckets.map((b) => Int32Array.from(b))
    s.a0 = reducedMotion() ? -1e6 : performance.now()
    setHover(-1)
    setPinned(false)
    cancelAnimationFrame(s.raf)
    s.raf = requestAnimationFrame(draw)
  }, [companies, isLit, draw, W, H, layout, groups])

  // hover layer: the hovered company, faint links to the same firm's other holdings, and those holdings picked out
  useEffect(() => {
    const el = over.current
    const s = sim.current
    if (!el || !s || !companies) return
    const ctx = el.getContext("2d")
    if (!ctx) return
    const dpr = el.width / (W || 1)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    if (hover < 0 || s.moving) return
    const c = companies[hover]
    const mates = firmIndex.get(c.firm.slug) ?? []
    const x = s.cx[hover]
    const y = s.cy[hover]
    ctx.strokeStyle = "rgba(255,255,255,0.13)"
    ctx.lineWidth = 0.75
    ctx.beginPath()
    for (const i of mates) {
      if (i === hover) continue
      ctx.moveTo(x, y)
      ctx.lineTo(s.cx[i], s.cy[i])
    }
    ctx.stroke()
    for (const i of mates) {
      ctx.fillStyle = QUAD_COLOR[companies[i].quadrant]
      ctx.beginPath()
      ctx.arc(s.cx[i], s.cy[i], s.r + 0.7, 0, TAU)
      ctx.fill()
    }
    ctx.fillStyle = "#ffffff"
    ctx.beginPath()
    ctx.arc(x, y, s.r + 1.6, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = "#ffffff"
    ctx.lineWidth = 1.25
    ctx.beginPath()
    ctx.arc(x, y, s.r + 6, 0, TAU)
    ctx.stroke()
  }, [hover, companies, firmIndex, W, H, settled])

  useEffect(() => {
    const s = sim.current
    if (hover >= 0 && s) setShown({ i: hover, x: s.cx[hover], y: s.cy[hover] })
  }, [hover, settled])

  const nearest = (e: { clientX: number; clientY: number }, reach: number): number => {
    const s = sim.current
    const rect = ref.current?.getBoundingClientRect()
    if (!s || !rect || s.moving) return -1
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    let best = -1
    let bestD = reach * reach
    // lit dots win over dim ones at the same distance: a dim dot is only picked when no lit dot is in reach
    let bestLit = 0
    for (let i = 0; i < s.n; i++) {
      const dx = s.cx[i] - px
      if (dx > reach || dx < -reach) continue
      const dy = s.cy[i] - py
      const d2 = dx * dx + dy * dy
      if (d2 > reach * reach) continue
      if (s.lit[i] > bestLit || (s.lit[i] === bestLit && d2 < bestD)) {
        best = i
        bestD = d2
        bestLit = s.lit[i]
      }
    }
    return best
  }

  const open = (i: number, e?: { metaKey: boolean; ctrlKey: boolean }) => {
    if (!companies) return
    const to = itemHref(companies[i].slug)
    if (e && (e.metaKey || e.ctrlKey)) window.open(to, "_blank", "noopener")
    else location.hash = to
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || pinned) return
    if (card.current?.contains(e.target as Node)) return
    const next = nearest(e, 12)
    setHover((cur) => (cur === next ? cur : next))
  }
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a,button")) return
    const i = nearest(e, touch.current ? 22 : 12)
    if (i < 0) {
      setPinned(false)
      setHover(-1)
      return
    }
    // a finger has no hover: the first tap shows the card with a link, a mouse click goes straight to the company
    if (touch.current) {
      setHover(i)
      setPinned(true)
    } else open(i, e)
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = sim.current
    if (!s || !companies || s.moving || e.target !== e.currentTarget) return
    if (e.key === "Escape") {
      setHover(-1)
      setPinned(false)
      return
    }
    if (e.key === "Enter" && hover >= 0) return open(hover, e)
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!dir) return
    e.preventDefault()
    let from = hover
    if (from < 0) {
      // start on the highest scoring lit company
      for (let i = 0; i < s.n; i++) if (s.lit[i] && (from < 0 || companies[i].score > companies[from].score)) from = i
      if (from >= 0) setHover(from)
      return
    }
    let best = -1
    let bestCost = Infinity
    for (let i = 0; i < s.n; i++) {
      if (i === from || !s.lit[i]) continue
      const dx = s.cx[i] - s.cx[from]
      const dy = s.cy[i] - s.cy[from]
      const along = dx * dir[0] + dy * dir[1]
      if (along <= 0.01) continue
      const across = Math.abs(dx * dir[1] + dy * dir[0])
      const cost = along + across * 3
      if (cost < bestCost) {
        best = i
        bestCost = cost
      }
    }
    if (best >= 0) setHover(best)
  }

  // a pinned card closes on a press outside the field
  useEffect(() => {
    if (!pinned) return
    const onDown = (e: globalThis.PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setPinned(false)
        setHover(-1)
      }
    }
    addEventListener("pointerdown", onDown)
    return () => removeEventListener("pointerdown", onDown)
  }, [pinned, ref])

  const tip = shown && companies ? companies[shown.i] : null
  const mates = tip ? (firmIndex.get(tip.firm.slug)?.length ?? 1) - 1 : 0
  const cardW = Math.min(256, Math.max(180, W - 8))
  const cardLeft = shown ? clamp(shown.x - cardW / 2, 4, Math.max(4, W - cardW - 4)) : 0
  const below = shown ? shown.y < 170 : false
  const cardStyle = shown ? (below ? { left: cardLeft, top: shown.y + 16 } : { left: cardLeft, bottom: H - shown.y + 16 }) : { left: 0, top: 0 }
  const active = hover >= 0

  const s = sim.current
  const markIndex = useMemo(() => (markSlug && companies ? companies.findIndex((c) => c.slug === markSlug) : -1), [markSlug, companies])
  const markAt = markIndex >= 0 && s && !s.moving && settled >= 0 ? { x: s.cx[markIndex], y: s.cy[markIndex] } : null
  const still = reducedMotion()
  const arrive = still || !changed.current ? undefined : { animation: "screen-in 360ms ease-out 520ms both" }
  const sx = (v: number) => (deco ? deco.ml + (v / 100) * deco.pw : 0)
  const sy = (v: number) => (deco ? deco.mt + (1 - v / 100) * deco.ph : 0)
  const scoreX = (v: number) => (deco ? deco.ml + ((v - deco.binLo) / (deco.binHi - deco.binLo + 1)) * deco.pw : 0)

  return (
    <div className={cn("min-w-0", className)} data-testid="company-field" data-layout={layout} data-settled={settled} data-hover={hover >= 0 && companies ? companies[hover].slug : ""}>
      <div
        ref={ref}
        tabIndex={0}
        role="application"
        aria-label={companies ? `${companies.length.toLocaleString("en-US")} companies as dots. Arrow keys move between companies, Enter opens one.` : "Loading companies"}
        onPointerDown={(e) => (touch.current = e.pointerType === "touch")}
        onPointerMove={onMove}
        onPointerLeave={() => !pinned && setHover(-1)}
        onClick={onClick}
        onKeyDown={onKey}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && !pinned && setHover(-1)}
        className={cn("relative w-full touch-pan-y rounded-lg outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-black", active && "cursor-pointer")}
        style={{ height: H || undefined, minHeight: H ? undefined : 420 }}
      >
        <canvas ref={base} aria-hidden="true" className={cn("absolute inset-0 size-full transition-opacity duration-200 ease-out motion-reduce:transition-none", active ? "opacity-45" : "opacity-100")} />
        <canvas ref={over} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
        {deco && W > 0 && deco.layout === layout && (
          <div key={layout} className="pointer-events-none absolute inset-0" style={arrive} data-testid={`field-deco-${layout}`}>
            {layout === "map" && (
              <>
                <svg aria-hidden="true" width={W} height={H} className="absolute inset-0 overflow-visible">
                  {TICKS.map((v) => (
                    <g key={v} fill={MUTED} fontSize={12} className="tabular-nums">
                      <line x1={sx(v)} x2={sx(v)} y1={deco.mt} y2={deco.mt + deco.ph} stroke="rgba(255,255,255,0.055)" />
                      <line x1={deco.ml} x2={deco.ml + deco.pw} y1={sy(v)} y2={sy(v)} stroke="rgba(255,255,255,0.055)" />
                      <text x={sx(v)} y={deco.mt + deco.ph + 18} textAnchor={v === 0 ? "start" : v === 100 ? "end" : "middle"}>
                        {v}
                      </text>
                      {!(narrow && v === 50) && (
                        <text x={deco.ml - 8} y={sy(v)} textAnchor="end" dominantBaseline={v === 0 ? "auto" : v === 100 ? "hanging" : "middle"}>
                          {v}
                        </text>
                      )}
                    </g>
                  ))}
                  <g stroke="rgba(255,255,255,0.4)" strokeDasharray="3 4">
                    <line x1={sx(medD)} x2={sx(medD)} y1={deco.mt} y2={deco.mt + deco.ph} />
                    <line x1={deco.ml} x2={deco.ml + deco.pw} y1={sy(medO)} y2={sy(medO)} />
                  </g>
                  <text x={deco.ml + deco.pw / 2} y={H - 2} textAnchor="middle" fill={MUTED} fontSize={12}>
                    Durability
                  </text>
                  <text transform={`translate(${narrow ? 8 : 11} ${deco.mt + deco.ph * (narrow ? 0.72 : 0.5)}) rotate(-90)`} textAnchor="middle" fill={MUTED} fontSize={12}>
                    Opportunity
                  </text>
                  {narrow ? (
                    <g fill="#ffffff" fontSize={12} className="tabular-nums">
                      <text x={sx(medD)} y={deco.mt + deco.ph + 18} textAnchor="middle">
                        {medD}
                      </text>
                      <text x={deco.ml - 8} y={sy(medO)} textAnchor="end" dominantBaseline="middle">
                        {medO}
                      </text>
                    </g>
                  ) : (
                    <g fill="#c9cfda" fontSize={12} className="tabular-nums">
                      <text x={sx(medD) - 7} y={deco.mt + deco.ph - 9} textAnchor="end">
                        Median durability {medD}
                      </text>
                      <text x={deco.ml + 8} y={sy(medO) - 8}>
                        Median opportunity {medO}
                      </text>
                    </g>
                  )}
                </svg>
                {(
                  [
                    ["Hail Mary", { left: deco.ml + 10, top: deco.mt + 10 }],
                    ["Star", { right: 18, top: deco.mt + 10 }],
                    ["Cooked", { left: deco.ml + 10, top: deco.mt + deco.ph - 24 }],
                    ["Fortress", { right: 18, top: deco.mt + deco.ph - 24 }],
                  ] as const
                ).map(([q, pos]) => (
                  <span key={q} className="absolute text-[12px] leading-none font-medium text-white/80 sm:text-[13px]" style={pos}>
                    {q}
                  </span>
                ))}
              </>
            )}
            {layout === "score" && (
              <svg aria-hidden="true" width={W} height={H} className="absolute inset-0 overflow-visible">
                <line x1={deco.ml} x2={deco.ml + deco.pw} y1={deco.mt + deco.ph + 0.5} y2={deco.mt + deco.ph + 0.5} stroke="rgba(255,255,255,0.14)" />
                {Array.from({ length: 11 }, (_, k) => k * 10)
                  .filter((v) => v >= deco.binLo && v <= deco.binHi)
                  .map((v) => (
                    <text key={v} x={scoreX(v + 0.5)} y={deco.mt + deco.ph + 18} textAnchor="middle" fill={MUTED} fontSize={12} className="tabular-nums">
                      {v}
                    </text>
                  ))}
                <line x1={scoreX(medScore)} x2={scoreX(medScore)} y1={deco.mt - 8} y2={deco.mt + deco.ph} stroke="rgba(255,255,255,0.4)" strokeDasharray="3 4" />
                <text x={scoreX(medScore) + 7} y={deco.mt + 2} fill="#c9cfda" fontSize={12} className="tabular-nums">
                  Median AI score {medScore}
                </text>
                <text x={deco.ml + deco.pw / 2} y={H - 1} textAnchor="middle" fill={MUTED} fontSize={12}>
                  AI score
                </text>
              </svg>
            )}
          </div>
        )}
        {deco && W > 0 && deco.layout === layout && grouped && (
          <ul key={`groups-${layout}`} className="absolute inset-0" style={arrive} data-testid="field-groups">
            {deco.labels.map((l) => {
              const text = (
                <>
                  <span className="line-clamp-2 text-[12px] leading-tight text-balance [overflow-wrap:anywhere] text-white/85 group-hover:text-white group-hover:underline group-hover:underline-offset-4 sm:text-[13px]">{l.title}</span>
                  <span className="mt-1 block truncate text-[11px] leading-tight text-muted-foreground tabular-nums sm:text-[12px]">{l.sub}</span>
                </>
              )
              return (
                <li key={l.title} className="absolute px-0.5 text-center" style={{ left: l.x, top: l.y, width: l.w }}>
                  {l.href ? (
                    <a href={l.href} className="group pointer-events-auto block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      {text}
                    </a>
                  ) : (
                    text
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {markAt && markIndex >= 0 && companies && hover !== markIndex && (
          <>
            <span aria-hidden="true" className="pointer-events-none absolute size-[17px] -translate-1/2 rounded-full border-[1.5px] border-white" style={{ left: markAt.x, top: markAt.y }} data-testid="field-mark" />
            <span className="pointer-events-none absolute max-w-[200px] truncate rounded-md border border-[var(--line)] bg-[#0e0f12] px-2 py-1 text-xs font-medium text-white" style={markAt.x > W - 220 ? { right: W - markAt.x + 14, top: markAt.y - 13 } : { left: markAt.x + 14, top: markAt.y - 13 }}>
              {companies[markIndex].name}
            </span>
          </>
        )}
        {companies === null && <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">Loading companies</p>}
        <div
          ref={card}
          aria-hidden={!active}
          data-testid="field-card"
          data-open={active ? "true" : "false"}
          className={cn("absolute z-20 rounded-lg border border-[var(--line)] bg-[#0e0f12] px-3 pt-2.5 pb-2.5 text-xs shadow-xl transition-opacity duration-150 ease-out motion-reduce:transition-none", active ? "opacity-100" : "opacity-0", pinned ? "pointer-events-auto cursor-default" : "pointer-events-none")}
          style={{ ...cardStyle, width: cardW }}
        >
          {tip && (
            <>
              <p className="truncate text-[13px] font-medium text-white">{tip.name}</p>
              <p className="truncate text-muted-foreground">
                {tip.firm.name}
                {tip.vertical ? `, ${tip.vertical.name}` : ""}
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2 tabular-nums">
                {[
                  ["Durability", String(tip.d)],
                  ["Opportunity", String(tip.o)],
                  ["AI score", tip.score.toFixed(1)],
                ].map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <span className="block text-[13px] text-white">{v}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{k}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2.5 flex items-center gap-1.5 text-[#c9cfda]">
                <span aria-hidden="true" className="size-2 rounded-full" style={{ background: QUAD_COLOR[tip.quadrant] }} />
                {tip.quadrant}
              </p>
              {mates > 0 && (
                <p className="mt-2 border-t border-[var(--hairline)] pt-2 text-muted-foreground tabular-nums">
                  Linked to {mates.toLocaleString("en-US")} other {tip.firm.name} {mates === 1 ? "holding" : "holdings"}
                </p>
              )}
              {pinned && (
                <a href={itemHref(tip.slug)} tabIndex={active ? 0 : -1} className="mt-2.5 flex h-8 items-center justify-center gap-1.5 rounded-md bg-white text-[13px] font-medium text-black outline-none focus-visible:ring-2 focus-visible:ring-ring" data-testid="field-card-open">
                  Open company
                  <ArrowRightIcon className="size-3.5" />
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
})

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react"
import NumberFlow from "@number-flow/react"
import { QUADRANTS, quadrantOf, type QuadCounts, type Quadrant, type ScoredCompany } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// A portfolio on the durability and opportunity field, with the whole index faint behind it.
// Durability is published in whole numbers and opportunity in steps of 2.5, so companies share positions:
// each position is one dot, larger when several holdings sit on it.
//
// The field is linked to the table beside it in both directions. The page passes `mark` (the company whose
// table row is under the pointer) and the field rings its dot; the field reports the position under the
// pointer through `onActive` and the page lights those rows. Tapping a dot pins its card, so it works by touch.
// The portfolio fades in once, quadrant by quadrant, while the four counts roll up: after that nothing moves
// on its own. Under reduced motion it is simply there.

export type FieldCell = { d: number; o: number; quadrant: Quadrant; items: ScoredCompany[] }

type Props = {
  companies: ScoredCompany[] | null
  /** Every position in the index with its company count (stats.cells), drawn faint for context. */
  backdrop: [d: number, o: number, count: number][] | null
  medD: number
  medO: number
  /** Counts for the corner labels, in QUADRANTS order. */
  counts: QuadCounts | null
  /** The company to ring, usually the table row under the pointer. */
  mark?: ScoredCompany | null
  /** Called when the position under the pointer (or pinned by a tap) changes. */
  onActive?: (cell: FieldCell | null) => void
  itemHref: (slug: string) => string
  className?: string
}

const SIZE = 440 // viewBox units, square
const PAD = { l: 30, r: 8, t: 1, b: 26 }
const X = (d: number) => PAD.l + (d / 100) * (SIZE - PAD.l - PAD.r)
const Y = (o: number) => SIZE - PAD.b - (o / 100) * (SIZE - PAD.t - PAD.b)
const CORNER: Record<Quadrant, string> = { "Hail Mary": "top-2.5 left-[calc(6.8%+10px)]", Star: "top-2.5 right-[calc(1.8%+10px)] text-right", Cooked: "bottom-[calc(5.9%+10px)] left-[calc(6.8%+10px)]", Fortress: "bottom-[calc(5.9%+10px)] right-[calc(1.8%+10px)] text-right" }

export const PortfolioField = memo(function PortfolioField({ companies, backdrop, medD, medO, counts, mark, onActive, itemHref, className }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const groups = useRef<SVGGElement>(null)
  const [hover, setHover] = useState<FieldCell | null>(null)
  const [pin, setPin] = useState<FieldCell | null>(null)
  const [settled, setSettled] = useState(false)

  const cells = useMemo(() => {
    const map = new Map<number, FieldCell>()
    for (const c of companies ?? []) {
      const key = c.d * 1000 + c.o * 10
      let cell = map.get(key)
      if (!cell) map.set(key, (cell = { d: c.d, o: c.o, quadrant: quadrantOf(c.d, c.o, { medD, medO }), items: [] }))
      cell.items.push(c)
    }
    return [...map.values()].sort((a, b) => b.items.length - a.items.length) // small dots are drawn last, on top
  }, [companies, medD, medO])
  const radius = (n: number) => 3.2 + Math.sqrt(n - 1) * 1.7

  // the one entrance: each quadrant's dots fade up in turn while the corner counts roll from zero
  const ready = cells.length > 0
  // a layout effect, so the dots are already transparent in the first frame they are painted in
  useLayoutEffect(() => {
    if (!ready) return
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!reduce) {
      groups.current?.querySelectorAll<SVGGElement>("[data-quad]").forEach((g, i) => {
        g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: 80 + i * 110, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" })
      })
    }
    const id = requestAnimationFrame(() => setSettled(true))
    return () => cancelAnimationFrame(id)
  }, [ready])

  const active = pin ?? hover
  const report = useRef(onActive)
  report.current = onActive
  useEffect(() => report.current?.(active), [active])

  const nearest = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const k = SIZE / rect.width
    const x = (e.clientX - rect.left) * k
    const y = (e.clientY - rect.top) * k
    let best: FieldCell | null = null
    let dist = (e.pointerType === "touch" ? 26 : 16) * k
    for (const c of cells) {
      const d = Math.hypot(X(c.d) - x, Y(c.o) - y) - radius(c.items.length)
      if (d < dist) {
        dist = d
        best = c
      }
    }
    return best
  }
  // a tap outside the field lets go of a pinned card
  useEffect(() => {
    if (!pin) return
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setPin(null)
    }
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setPin(null)
    addEventListener("pointerdown", away)
    addEventListener("keydown", esc)
    return () => {
      removeEventListener("pointerdown", away)
      removeEventListener("keydown", esc)
    }
  }, [pin])

  const marked = mark ? cells.find((c) => c.d === mark.d && c.o === mark.o) : undefined
  const ring = active ?? marked
  const left = active ? X(active.d) / SIZE : 0
  const top = active ? Y(active.o) / SIZE : 0
  return (
    <div ref={box} className={cn("relative aspect-square w-full select-none", className)} data-testid="portfolio-field">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="block size-full touch-manipulation"
        role="img"
        aria-label={companies ? `${companies.length} holdings by durability and opportunity. ${QUADRANTS.map((q, i) => `${q} ${counts?.[i] ?? 0}`).join(", ")}.` : "Loading the portfolio"}
        onPointerMove={(e) => e.pointerType !== "touch" && setHover(nearest(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          const cell = nearest(e as unknown as PointerEvent<SVGSVGElement>)
          setPin(cell && cell !== pin ? cell : null)
        }}
      >
        <rect x={PAD.l} y={PAD.t} width={SIZE - PAD.l - PAD.r} height={SIZE - PAD.t - PAD.b} fill="none" stroke="rgba(255,255,255,0.08)" />
        <g fill="#ffffff">
          {backdrop?.map(([d, o, n]) => (
            <circle key={`${d} ${o}`} cx={X(d)} cy={Y(o)} r={1.1 + Math.sqrt(n) * 0.28} fillOpacity={0.1} />
          ))}
        </g>
        <line x1={X(medD)} x2={X(medD)} y1={PAD.t} y2={SIZE - PAD.b} stroke="rgba(255,255,255,0.22)" />
        <line x1={PAD.l} x2={SIZE - PAD.r} y1={Y(medO)} y2={Y(medO)} stroke="rgba(255,255,255,0.22)" />
        <g fill="#8d95a5" fontSize={11} className="tabular-nums">
          <text x={X(medD)} y={SIZE - 9} textAnchor="middle">
            {medD}
          </text>
          <text x={PAD.l - 6} y={Y(medO) + 4} textAnchor="end">
            {medO}
          </text>
          <text x={SIZE - PAD.r} y={SIZE - 9} textAnchor="end">
            Durability
          </text>
          <text x={PAD.l} y={SIZE - 9}>
            0
          </text>
          <text transform={`translate(${PAD.l - 8} ${PAD.t}) rotate(-90)`} textAnchor="end">
            Opportunity
          </text>
        </g>
        <g ref={groups}>
          {QUADRANTS.map((q) => (
            <g key={q} data-quad={q} fill="#ffffff" stroke="#000000" strokeWidth={1}>
              {cells.map((c) => (c.quadrant === q ? <circle key={`${c.d} ${c.o}`} cx={X(c.d)} cy={Y(c.o)} r={radius(c.items.length)} fillOpacity={0.92} /> : null))}
            </g>
          ))}
        </g>
        {ring && <circle cx={X(ring.d)} cy={Y(ring.o)} r={radius(ring.items.length) + 4} fill="none" stroke="#ffffff" strokeWidth={1.5} data-testid="field-ring" />}
      </svg>
      {QUADRANTS.map((q, i) => (
        <p key={q} className={cn("pointer-events-none absolute text-[12px] leading-tight text-muted-foreground", CORNER[q])}>
          {q}
          <span className="block text-[15px] font-medium text-white tabular-nums">{counts ? <NumberFlow value={settled ? counts[i] : 0} /> : ""}</span>
        </p>
      ))}
      {!active && marked && mark && (
        <p className="pointer-events-none absolute z-10 max-w-[60%] truncate rounded-md bg-white px-2 py-1 text-[12px] font-medium text-black" style={{ left: `${(X(marked.d) / SIZE) * 100}%`, top: `${(Y(marked.o) / SIZE) * 100}%`, transform: `translate(${X(marked.d) / SIZE > 0.6 ? "calc(-100% - 12px)" : "12px"}, -50%)` }} data-testid="field-mark">
          {mark.name}
        </p>
      )}
      {active && (
        <div
          className={cn("absolute z-10 w-[220px] max-w-[70%] rounded-lg border border-[var(--line)] bg-popover p-3 text-[13px] shadow-lg", !pin && "pointer-events-none")}
          style={{ left: `${left * 100}%`, top: `${top * 100}%`, transform: `translate(${left > 0.55 ? "calc(-100% - 14px)" : "14px"}, ${top > 0.6 ? "calc(-100% + 14px)" : "-14px"})` }}
          data-testid="field-card"
        >
          <p className="text-muted-foreground tabular-nums">
            Durability <span className="text-white">{active.d}</span>, opportunity <span className="text-white">{active.o}</span>
          </p>
          <ul className={cn("mt-1.5 space-y-0.5", pin && "max-h-[180px] overflow-y-auto")}>
            {(pin ? active.items : active.items.slice(0, 4)).map((c) => (
              <li key={c.slug} className="truncate">
                {pin ? (
                  <a href={itemHref(c.slug)} className="rounded-sm font-medium text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
                    {c.name}
                  </a>
                ) : (
                  <span className="font-medium text-white">{c.name}</span>
                )}
              </li>
            ))}
          </ul>
          {!pin && <p className="mt-1.5 text-[12px] text-muted-foreground">{active.items.length > 4 ? `and ${active.items.length - 4} more. ` : ""}Click to keep this open.</p>}
        </div>
      )}
    </div>
  )
})

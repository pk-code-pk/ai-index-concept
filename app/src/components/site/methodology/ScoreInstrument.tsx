import { useEffect, useLayoutEffect, useRef, useState } from "react"
import NumberFlow from "@number-flow/react"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { QUESTIONS } from "@/lib/assessment"
import { percentileOf, quadrantOf, type Quadrant, type SiteStats } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// "Build a score": nine sliders, one per factor, on Ciridae's 1 to 10 scale. The ring, the two totals, the
// quadrant and a dot on a small map of the index all follow the sliders, with the same arithmetic the index
// uses. A named starting point loads Ciridae's nine published ratings for that index company.

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)"
const D = QUESTIONS.map((q, i) => ({ q, i })).filter((x) => x.q.dim === "D")
const O = QUESTIONS.map((q, i) => ({ q, i })).filter((x) => x.q.dim === "O")
// 7, 7, 6, 7, 6 gives durability 66 and 5, 5, 6, 5 gives opportunity 52.5: today's index medians
const AT_MEDIANS = [7, 7, 6, 7, 6, 5, 5, 6, 5]
const BAND = ["Strongly against", "Against", "Mixed", "In favour", "Strongly in favour"]
const band = (v: number) => BAND[Math.min(4, Math.floor((v - 1) / 2))]

export function scoreRatings(ratings: number[]) {
  const sum = (rows: typeof D) => rows.reduce((s, r) => s + ratings[r.i], 0)
  const d = 0.2 * sum(D) * 10
  const o = 0.25 * sum(O) * 10
  return { d, o, score: Math.sqrt(d * o) }
}

function Ring({ score, className }: { score: number; className?: string }) {
  const c = 2 * Math.PI * 45
  return (
    <div className={cn("relative", className)} role="img" aria-label={`AI score ${score.toFixed(1)} out of 100`}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" fill="none">
        <circle cx="50" cy="50" r="45" strokeWidth="5" stroke="rgba(255,255,255,0.1)" />
        <circle cx="50" cy="50" r="45" strokeWidth="5" stroke="var(--brand)" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} className="motion-reduce:transition-none!" style={{ transition: `stroke-dashoffset 320ms ${EASE}` }} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <NumberFlow value={score} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} className="font-heading text-[26px] leading-none font-medium tracking-[-0.035em] text-white tabular-nums lg:text-[40px]" data-testid="instrument-score" />
        <span className="mt-1 hidden text-xs text-muted-foreground lg:block">AI score</span>
      </span>
    </div>
  )
}

/** The index as a faint cloud, the two medians, and one dot for the score being built. */
function QuadrantPad({ d, o, stats, quadrant }: { d: number; o: number; stats: SiteStats | null; quadrant: Quadrant | null }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState(0)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize(el.clientWidth))
    ro.observe(el)
    setSize(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const cv = canvas.current
    if (!cv || !size || !stats) return
    const dpr = Math.min(2, devicePixelRatio || 1)
    cv.width = size * dpr
    cv.height = size * dpr
    const g = cv.getContext("2d")
    if (!g) return
    g.scale(dpr, dpr)
    g.clearRect(0, 0, size, size)
    g.fillStyle = "rgba(255,255,255,0.3)"
    const k = size / 280
    for (const [cd, co, count] of stats.cells) {
      g.beginPath()
      g.arc((cd / 100) * size, (1 - co / 100) * size, Math.max(0.5, (0.7 + Math.sqrt(count) * 0.3) * k), 0, Math.PI * 2)
      g.fill()
    }
  }, [size, stats])
  const medD = stats?.medD ?? 66
  const medO = stats?.medO ?? 52.5
  const x = (d / 100) * size
  const y = (1 - o / 100) * size
  const glide = { transition: `transform 320ms ${EASE}` }
  const corner = (name: Quadrant, place: string) => (
    <span className={cn("absolute hidden text-xs transition-colors duration-200 lg:block", place, quadrant === name ? "text-white" : "text-muted-foreground/60")}>{name}</span>
  )
  return (
    <div>
      <div ref={box} className="relative aspect-square w-full overflow-hidden rounded-md border border-[var(--hairline)] lg:rounded-lg" data-testid="instrument-pad" data-quadrant={quadrant ?? ""}>
        <canvas ref={canvas} className="absolute inset-0 size-full" aria-hidden="true" />
        <span aria-hidden="true" className="absolute inset-y-0 w-px border-l border-dashed border-white/30" style={{ left: `${medD}%` }} />
        <span aria-hidden="true" className="absolute inset-x-0 h-px border-t border-dashed border-white/30" style={{ top: `${100 - medO}%` }} />
        {corner("Hail Mary", "top-2 left-2.5")}
        {corner("Star", "top-2 right-2.5")}
        {corner("Cooked", "bottom-2 left-2.5")}
        {corner("Fortress", "right-2.5 bottom-2")}
        {size > 0 && (
          <>
            <span aria-hidden="true" className="absolute top-0 left-0 h-full w-px bg-white/20 motion-reduce:transition-none!" style={{ transform: `translateX(${x}px)`, ...glide }} />
            <span aria-hidden="true" className="absolute top-0 left-0 h-px w-full bg-white/20 motion-reduce:transition-none!" style={{ transform: `translateY(${y}px)`, ...glide }} />
            <span aria-hidden="true" data-testid="instrument-dot" className="absolute top-0 left-0 -mt-1.5 -ml-1.5 size-3 rounded-full bg-brand ring-2 ring-black motion-reduce:transition-none!" style={{ transform: `translate(${x}px, ${y}px)`, ...glide }} />
          </>
        )}
      </div>
      <p className="mt-2.5 hidden text-xs leading-snug text-muted-foreground lg:block">Durability runs across, opportunity up. The faint dots are the index, the dashed lines its medians.</p>
    </div>
  )
}

function Factor({ index, value, onChange }: { index: number; value: number; onChange: (v: number) => void }) {
  const q = QUESTIONS[index]
  return (
    <li className="py-3.5" data-testid={`factor-${q.code}`}>
      <div className="flex items-baseline justify-between gap-4">
        <span id={`factor-${q.code}-label`} className="min-w-0 text-[15px] leading-snug text-white">
          {q.topic}
        </span>
        <span className="flex shrink-0 items-baseline gap-2.5 tabular-nums">
          <span className="hidden text-[13px] text-muted-foreground sm:inline">{band(value)}</span>
          <span className="w-5 text-right text-[15px] font-medium text-white" data-testid={`factor-${q.code}-value`}>
            {value}
          </span>
        </span>
      </div>
      <Slider className="mt-3" min={1} max={10} step={1} value={[value]} onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : v)} aria-labelledby={`factor-${q.code}-label`} />
      <div className="mt-1.5 flex justify-between px-[5.5px]" aria-hidden="true">
        {Array.from({ length: 10 }, (_, k) => (
          <span key={k} className={cn("h-1 w-px", k + 1 <= value ? "bg-white/45" : "bg-white/15")} />
        ))}
      </div>
    </li>
  )
}

function Group({ title, weight, total, rows, ratings, set, testId }: { title: string; weight: string; total: number; rows: typeof D; ratings: number[]; set: (i: number, v: number) => void; testId: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 border-b border-[var(--hairline)] pb-3">
        <p className="text-[17px] font-medium text-white">
          {title} <span className="ml-1.5 text-[13px] font-normal text-muted-foreground">{weight}</span>
        </p>
        <NumberFlow value={total} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} className="font-heading text-[22px] leading-none font-medium tracking-[-0.03em] text-white tabular-nums" data-testid={testId} />
      </div>
      <ul className="divide-y divide-[var(--hairline)]">
        {rows.map((r) => (
          <Factor key={r.q.code} index={r.i} value={ratings[r.i]} onChange={(v) => set(r.i, v)} />
        ))}
      </ul>
    </div>
  )
}

const MEDIANS = "medians"
const CUSTOM = "custom"

/** A real index company to start from: Ciridae's nine ratings in D1..D5, O1..O4 order. */
export type Preset = { slug: string; name: string; ratings: number[] }

export function ScoreInstrument({ stats, presets }: { stats: SiteStats | null; presets: Preset[] }) {
  const [ratings, setRatings] = useState(AT_MEDIANS)
  const [shape, setShape] = useState(MEDIANS)
  const { d, o, score } = scoreRatings(ratings)
  const quadrant = stats ? quadrantOf(d, o, stats) : null
  const pct = stats ? percentileOf(Math.round(score * 10) / 10, stats) : null
  const label = shape === MEDIANS ? "The index medians" : shape === CUSTOM ? "Your own settings" : (presets.find((c) => c.slug === shape)?.name ?? "A company")

  const set = (i: number, v: number) => {
    setRatings((r) => r.map((x, k) => (k === i ? v : x)))
    setShape(CUSTOM)
  }
  const load = (next: string) => {
    if (next === CUSTOM) return
    setShape(next)
    if (next === MEDIANS) return setRatings(AT_MEDIANS)
    const c = presets.find((x) => x.slug === next)
    if (c) setRatings(c.ratings)
  }

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[#060709]" data-testid="score-instrument" data-quadrant={quadrant ?? ""} data-score={score.toFixed(1)}>
      <div className="flex flex-col gap-3 border-b border-[var(--hairline)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p className="text-sm text-muted-foreground">Rate each factor from 1 to 10. Arrow keys move a slider one step.</p>
        <Select value={shape} onValueChange={(v) => load(String(v))}>
          <SelectTrigger aria-label="Start from" data-testid="instrument-shape" className="h-9! w-full shrink-0 rounded-full border-[var(--line)] bg-white/[0.03] pr-3 pl-4 text-sm text-white sm:w-[290px]">
            <SelectValue className="truncate">{() => <span className="truncate">Start from: {label}</span>}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} align="end" className="max-h-[min(420px,var(--available-height))] w-auto max-w-[min(92vw,340px)] min-w-(--anchor-width) p-1">
            <SelectItem value={MEDIANS}>The index medians</SelectItem>
            {shape === CUSTOM && <SelectItem value={CUSTOM}>Your own settings</SelectItem>}
            {presets.length > 0 && (
              <>
                <SelectSeparator />
                <SelectGroup>
                  <SelectLabel className="text-xs text-muted-foreground">Ciridae's ratings for an index company</SelectLabel>
                  {presets.map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>
                      <span className="truncate">{c.name}</span>
                    </SelectItem>
                  ))}
                </SelectGroup>
              </>
            )}
          </SelectContent>
        </Select>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_312px]">
        {/* readout: a compact bar that stays in view on phones, a column on the right on desktop */}
        <div className="sticky top-[100px] z-20 border-b border-[var(--hairline)] bg-[#060709] lg:static lg:order-2 lg:border-b-0 lg:border-l lg:bg-transparent">
          <div className="grid grid-cols-[76px_minmax(0,1fr)_84px] items-center gap-4 px-5 py-4 lg:sticky lg:top-24 lg:block lg:space-y-6 lg:p-7">
            <Ring score={score} className="size-[76px] lg:mx-auto lg:size-[168px]" />
            <div className="min-w-0 lg:text-center" aria-live="polite">
              <p className="font-heading text-[22px] leading-none font-medium tracking-[-0.025em] text-white lg:text-[28px]">
                <span key={quadrant ?? "none"} className="inline-block motion-safe:animate-[screen-in_220ms_ease-out_both]" data-testid="instrument-quadrant">
                  {quadrant ?? "Loading"}
                </span>
              </p>
              <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground tabular-nums lg:mt-2">
                {pct === null ? "Loading the index" : `Above ${pct}% of the index`}
                <span className="lg:hidden">
                  <br />
                  D {d.toFixed(1)}, O {o.toFixed(1)}
                </span>
              </p>
            </div>
            <QuadrantPad d={d} o={o} stats={stats} quadrant={quadrant} />
          </div>
        </div>

        <div className="space-y-8 px-5 py-6 sm:px-7 lg:order-1 lg:py-7">
          <Group title="Durability" weight="five factors, 20% each" total={d} rows={D} ratings={ratings} set={set} testId="instrument-d" />
          <Group title="Opportunity" weight="four factors, 25% each" total={o} rows={O} ratings={ratings} set={set} testId="instrument-o" />
        </div>
      </div>
    </div>
  )
}

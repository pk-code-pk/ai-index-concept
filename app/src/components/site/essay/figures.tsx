import { memo, useEffect, useMemo, useState, type ReactNode } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { RankBar } from "@/components/site/RankBar"
import { f1, int, plural, signed, signedPct } from "@/components/site/format"
import { AXIS, GRID, KIND_COLOR, KIND_LABEL, MARK, QUAD_COLOR, QUINTILE_COLOR, RULE } from "@/components/site/essay/palette"
import { href } from "@/lib/route"
import { QUADRANTS, type EssayData, type Quadrant } from "@/lib/site-data"

// The essay's charts, rebuilt from the series Ciridae published with it (src/data/site/essay.json).
// Every plot has a hover card (the shared ChartTooltip: it appears at the point and fades in), a legend when
// there is more than one series, and a fixed height so nothing below it moves while it draws.

const NO_CONFIG = {} satisfies ChartConfig
const BRAND = "var(--brand)"

function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof matchMedia === "function" && matchMedia("(max-width: 639px)").matches)
  useEffect(() => {
    const mq = matchMedia("(max-width: 639px)")
    const on = () => setNarrow(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return narrow
}

function Tip({ title, children, hint }: { title: ReactNode; children?: ReactNode; hint?: string }) {
  return (
    <div className="max-w-[260px] min-w-[150px] rounded-lg border border-[var(--line)] bg-[#0e0f12] px-3 py-2 text-xs shadow-xl" data-testid="figure-tip">
      <p className="font-medium text-white">{title}</p>
      {children && <div className="mt-1.5 space-y-1 tabular-nums">{children}</div>}
      {hint && <p className="mt-1.5 text-muted-foreground">{hint}</p>}
    </div>
  )
}
function TipRow({ label, value, swatch }: { label: ReactNode; value: ReactNode; swatch?: string }) {
  return (
    <p className="flex items-center justify-between gap-5 text-muted-foreground">
      <span className="flex items-center gap-1.5">
        {swatch && <span className="size-2 shrink-0 rounded-[2px]" style={{ background: swatch }} />}
        {label}
      </span>
      <span className="text-[#e3e6ec]">{value}</span>
    </p>
  )
}

type Key = { label: ReactNode; color?: string; kind?: "dot" | "square" | "line" | "dash" }
function Legend({ items, className }: { items: Key[]; className?: string }) {
  return (
    <ul className={`mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground ${className ?? ""}`}>
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-2">
          {it.kind === "line" ? (
            <span className="h-0.5 w-4 rounded-full" style={{ background: it.color }} />
          ) : it.kind === "dash" ? (
            <span className="h-px w-4 border-t border-dashed" style={{ borderColor: it.color ?? "rgba(255,255,255,0.5)" }} />
          ) : (
            <span className={it.kind === "square" ? "size-2.5 rounded-[3px]" : "size-2.5 rounded-full"} style={{ background: it.color }} />
          )}
          <span>{it.label}</span>
        </li>
      ))}
    </ul>
  )
}

/** A name on the category axis, cut with an ellipsis so long names never push the plot off a phone. */
function NameTick({ x, y, payload, max = 30 }: { x?: number; y?: number; payload?: { value: string }; max?: number }) {
  const v = String(payload?.value ?? "")
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fill="#c9cfda" fontSize={12}>
      {v.length > max ? `${v.slice(0, max - 1).trimEnd()}…` : v}
    </text>
  )
}

/**
 * A single-line name beside a marked point. Recharts wraps long labels and centres them, which runs them into
 * neighbouring dots and off the plot edge, so the few labelled points say where their label goes.
 */
function pointLabel(place: (index: number) => { anchor?: "start" | "middle" | "end"; below?: boolean }) {
  return function PointLabel(p: { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown; index?: number }) {
    if (!p.value || p.index === undefined) return null
    const { anchor = "middle", below } = place(p.index)
    const w = Number(p.width ?? 0)
    const cx = Number(p.x) + w / 2
    const x = anchor === "end" ? cx + w / 2 + 2 : anchor === "start" ? cx - w / 2 - 2 : cx
    const y = below ? Number(p.y) + Number(p.height ?? 0) + 15 : Number(p.y) - 7
    return (
      <text x={x} y={y} textAnchor={anchor} fill="#e3e6ec" fontSize={12}>
        {String(p.value)}
      </text>
    )
  }
}

const open = (to: string) => {
  location.hash = to
}

// ---------- Figure 1: every company by durability and opportunity ----------
type Cell = { d: number; o: number; count: number; quadrant: Quadrant }
function CellTip({ active, payload }: { active?: boolean; payload?: { payload: Cell }[] }) {
  const c = payload?.[0]?.payload
  if (!active || !c) return null
  return (
    <Tip title={plural(c.count, "company", "companies")}>
      <TipRow label="Durability" value={c.d} />
      <TipRow label="Opportunity" value={c.o} />
      <TipRow label="Quadrant" value={c.quadrant} swatch={QUAD_COLOR[c.quadrant]} />
    </Tip>
  )
}

export const QuadrantMap = memo(function QuadrantMap({ essay }: { essay: EssayData }) {
  const groups = useMemo(() => QUADRANTS.map((name, i) => ({ name, data: essay.quadrants.cells.filter((c) => c[3] === i).map(([d, o, count]): Cell => ({ d, o, count, quadrant: name })) })), [essay])
  const narrow = useNarrow()
  const { d: medD, o: medO } = essay.thresholds
  const X = [15, 100]
  const Y = [10, 90]
  const areas: { name: Quadrant; x1: number; x2: number; y1: number; y2: number; pos: "insideTopLeft" | "insideTopRight" | "insideBottomLeft" | "insideBottomRight" }[] = [
    { name: "Hail Mary", x1: X[0], x2: medD, y1: medO, y2: Y[1], pos: "insideTopLeft" },
    { name: "Star", x1: medD, x2: X[1], y1: medO, y2: Y[1], pos: "insideTopRight" },
    { name: "Cooked", x1: X[0], x2: medD, y1: Y[0], y2: medO, pos: "insideBottomLeft" },
    { name: "Fortress", x1: medD, x2: X[1], y1: Y[0], y2: medO, pos: "insideBottomRight" },
  ]
  return (
    <div data-testid="essay-quadrants">
      <ChartContainer config={NO_CONFIG} className="mx-auto aspect-square w-full max-w-[560px]">
        <ScatterChart margin={{ top: 22, right: 10, bottom: 26, left: 4 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis type="number" dataKey="d" domain={X} ticks={[20, 40, 60, 80, 100]} tickLine={false} axisLine={false} tick={AXIS} label={{ value: "Durability", position: "insideBottom", offset: -14, ...AXIS }} />
          <YAxis type="number" dataKey="o" domain={Y} ticks={[20, 40, 60, 80]} tickLine={false} axisLine={false} tick={AXIS} width={44} label={{ value: "Opportunity", angle: -90, position: "insideLeft", offset: 12, ...AXIS }} />
          <ZAxis type="number" dataKey="count" range={narrow ? [8, 64] : [14, 150]} />
          {areas.map((a) => (
            <ReferenceArea key={a.name} x1={a.x1} x2={a.x2} y1={a.y1} y2={a.y2} stroke="none" fill="transparent" label={{ value: a.name, position: a.pos, offset: 12, fill: "#c9cfda", fontSize: 13, fontWeight: 500 }} />
          ))}
          <ReferenceLine x={medD} stroke={RULE} strokeDasharray="3 4" label={{ value: `Median ${medD}`, position: "top", offset: 8, ...AXIS }} />
          <ReferenceLine y={medO} stroke={RULE} strokeDasharray="3 4" label={{ value: `Median ${medO}`, position: "insideBottomRight", offset: 6, ...AXIS }} />
          <ChartTooltip cursor={false} content={<CellTip />} />
          {groups.map((g) => (
            <Scatter key={g.name} name={g.name} data={g.data} fill={QUAD_COLOR[g.name]} fillOpacity={0.6} isAnimationActive={false} activeShape={{ fill: QUAD_COLOR[g.name], fillOpacity: 1, stroke: "#fff", strokeWidth: 1.5 }} />
          ))}
        </ScatterChart>
      </ChartContainer>
      <Legend
        className="justify-center"
        items={QUADRANTS.map((q, i) => ({
          color: QUAD_COLOR[q],
          label: (
            <>
              <span className="text-white">{q}</span> {int(essay.quadrants.quad[i])}
            </>
          ),
        }))}
      />
    </div>
  )
})

// ---------- Figure 2: margin of safety against comparable returns, company level ----------
const BIN_X = 4
const BIN_Y = 5
type Bin = { x: number; y: number; x0: number; y0: number; count: number }
function BinTip({ active, payload }: { active?: boolean; payload?: { payload: Bin }[] }) {
  const b = payload?.[0]?.payload
  if (!active || !b) return null
  return (
    <Tip title={plural(b.count, "company", "companies")}>
      <TipRow label="Margin of safety" value={`${signed(b.x0, 0)} to ${signed(b.x0 + BIN_X, 0)}`} />
      <TipRow label="Comparable return" value={`${signedPct(b.y0, 0)} to ${signedPct(b.y0 + BIN_Y, 0)}`} />
    </Tip>
  )
}

export const MarginScatter = memo(function MarginScatter({ essay }: { essay: EssayData }) {
  const bins = useMemo(() => {
    const m = new Map<string, Bin>()
    for (const [margin, ret] of essay.mosCompany.points) {
      const bx = Math.floor(margin / BIN_X)
      const by = Math.floor(ret / BIN_Y)
      const k = `${bx}|${by}`
      const hit = m.get(k)
      if (hit) hit.count++
      else m.set(k, { x: bx * BIN_X + BIN_X / 2, y: by * BIN_Y + BIN_Y / 2, x0: bx * BIN_X, y0: by * BIN_Y, count: 1 })
    }
    return [...m.values()]
  }, [essay])
  const { slope, intercept } = essay.mosCompany.regression
  const X = [-52, 80]
  return (
    <div data-testid="essay-margin-scatter">
      <ChartContainer config={NO_CONFIG} className="aspect-auto h-[360px] w-full sm:h-[440px]">
        <ScatterChart margin={{ top: 10, right: 10, bottom: 26, left: 4 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis type="number" dataKey="x" domain={X} ticks={[-40, -20, 0, 20, 40, 60, 80]} tickFormatter={(v: number) => signed(v, 0)} tickLine={false} axisLine={false} tick={AXIS} label={{ value: "Margin of safety (durability minus opportunity)", position: "insideBottom", offset: -14, ...AXIS }} />
          <YAxis type="number" dataKey="y" domain={[-60, 100]} ticks={[-50, -25, 0, 25, 50, 75, 100]} tickFormatter={(v: number) => signedPct(v, 0)} tickLine={false} axisLine={false} tick={AXIS} width={48} />
          <ZAxis type="number" dataKey="count" range={[8, 190]} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" />
          <ChartTooltip cursor={false} content={<BinTip />} />
          <Scatter data={bins} fill={MARK} fillOpacity={0.42} isAnimationActive={false} activeShape={{ fill: "#fff", fillOpacity: 1, stroke: "#000", strokeWidth: 1.5 }} />
          <ReferenceLine segment={[{ x: X[0] + 2, y: slope * (X[0] + 2) + intercept }, { x: X[1], y: slope * X[1] + intercept }]} stroke={BRAND} strokeWidth={2} ifOverflow="visible" />
        </ScatterChart>
      </ChartContainer>
      <Legend
        items={[
          { color: "rgba(213,218,227,0.6)", label: "Companies sharing a cell, larger where there are more" },
          { kind: "line", color: BRAND, label: `Fitted trend, r² ${essay.mosCompany.regression.r2.toFixed(2)}` },
        ]}
      />
    </div>
  )
})

// ---------- Figure 3: cumulative return of public comparables by opportunity quintile ----------
const QUINTILE_KEYS = ["q1", "q2", "q3", "q4", "q5"] as const
type Day = { date: string } & Record<(typeof QUINTILE_KEYS)[number], number>
const shortDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}
function DayTip({ active, payload, labels }: { active?: boolean; payload?: { payload: Day }[]; labels: string[] }) {
  const day = payload?.[0]?.payload
  if (!active || !day) return null
  return (
    <Tip title={shortDate(day.date)}>
      {QUINTILE_KEYS.map((k, i) => (
        <TipRow key={k} label={labels[i]} value={signedPct(day[k])} swatch={QUINTILE_COLOR[i]} />
      ))}
    </Tip>
  )
}

export const QuintileTimeline = memo(function QuintileTimeline({ essay, marker }: { essay: EssayData; marker: string }) {
  const narrow = useNarrow()
  const { dates, series, labels } = essay.timeline
  const rows = useMemo(() => dates.map((date, i): Day => ({ date, q1: series[0][i], q2: series[1][i], q3: series[2][i], q4: series[3][i], q5: series[4][i] })), [dates, series])
  // one tick per month, on its first trading day
  const ticks = useMemo(() => dates.filter((d, i) => i > 0 && d.slice(0, 7) !== dates[i - 1].slice(0, 7)), [dates])
  const last = rows.length - 1
  const short = ["Lowest fifth", "2nd", "3rd", "4th", "Highest fifth"]
  const endLabel = (i: number) =>
    function End(p: { x?: number | string; y?: number | string; index?: number; value?: unknown }) {
      if (p.index !== last || p.x === undefined || p.y === undefined) return null
      const value = Number(p.value)
      return (
        <text x={Number(p.x) + 8} y={Number(p.y)} dy={4} fill="#e3e6ec" fontSize={12}>
          {narrow ? signedPct(value, 0) : `${i === 0 ? "Lowest" : "Highest"} ${signedPct(value)}`}
        </text>
      )
    }
  return (
    <div data-testid="essay-timeline">
      <ChartContainer config={NO_CONFIG} className="aspect-auto h-[320px] w-full sm:h-[400px]">
        <LineChart data={rows} margin={{ top: 22, right: narrow ? 38 : 104, bottom: 4, left: 4 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" ticks={ticks} tickFormatter={(d: string) => new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, 1).toLocaleDateString("en-US", { month: "short" })} tickLine={false} axisLine={false} tick={AXIS} tickMargin={8} />
          <YAxis tickFormatter={(v: number) => signedPct(v, 0)} ticks={[-10, 0, 10, 20]} domain={[-14, 26]} tickLine={false} axisLine={false} tick={AXIS} width={48} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.22)" />
          <ReferenceLine x={marker} stroke={RULE} strokeDasharray="3 4" label={{ value: narrow ? "Cowork launch" : "Claude Cowork launch", position: "top", offset: 8, ...AXIS }} />
          <ChartTooltip cursor={{ stroke: "rgba(255,255,255,0.28)", strokeWidth: 1 }} content={<DayTip labels={labels} />} />
          {QUINTILE_KEYS.map((k, i) => (
            <Line key={k} dataKey={k} type="linear" stroke={QUINTILE_COLOR[i]} strokeWidth={i === 0 || i === 4 ? 2 : 1.25} strokeOpacity={i === 0 || i === 4 ? 1 : 0.8} dot={false} activeDot={{ r: 3.5, fill: QUINTILE_COLOR[i], stroke: "#000", strokeWidth: 1.5 }} isAnimationActive={false} label={i === 0 || i === 4 ? endLabel(i) : undefined} />
          ))}
        </LineChart>
      </ChartContainer>
      <Legend items={short.map((label, i) => ({ kind: "line" as const, color: QUINTILE_COLOR[i], label }))} />
    </div>
  )
})

// ---------- Figure 4: margin of safety by sector ----------
type SectorRow = EssayData["mosByVertical"][number]
function SectorTip({ active, payload }: { active?: boolean; payload?: { payload: SectorRow }[] }) {
  const r = payload?.[0]?.payload
  if (!active || !r) return null
  return (
    <Tip title={r.name} hint={r.slug ? "Select the bar to open the sector" : undefined}>
      <TipRow label="Margin of safety" value={signed(r.gap)} />
      <TipRow label="Average durability" value={f1(r.avgD)} />
      <TipRow label="Average opportunity" value={f1(r.avgO)} />
      <TipRow label="Companies in the snapshot" value={int(r.n)} />
    </Tip>
  )
}

export const SectorGap = memo(function SectorGap({ essay }: { essay: EssayData }) {
  const narrow = useNarrow()
  const rows = essay.mosByVertical
  return (
    <div data-testid="essay-sector-gap">
      <ChartContainer config={NO_CONFIG} className="aspect-auto w-full" style={{ height: rows.length * 26 + 34 }}>
        <BarChart layout="vertical" data={rows} margin={{ top: 0, right: 44, bottom: 0, left: 0 }} barCategoryGap={7}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" domain={[-20, 50]} ticks={[-20, -10, 0, 10, 20, 30, 40, 50]} tickFormatter={(v: number) => signed(v, 0)} tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis type="category" dataKey="name" width={narrow ? 122 : 186} tick={<NameTick max={narrow ? 17 : 30} />} tickLine={false} axisLine={false} interval={0} />
          <ReferenceLine x={0} stroke={RULE} />
          <ChartTooltip cursor={{ fill: "rgba(255,255,255,0.05)" }} content={<SectorTip />} />
          <Bar dataKey="gap" fill={MARK} radius={2} isAnimationActive={false} cursor="pointer" onClick={(d: { payload?: SectorRow }) => d.payload?.slug && open(href.sector(d.payload.slug))}>
            <LabelList dataKey="gap" position="right" offset={8} formatter={(v: unknown) => signed(Number(v))} fill="#c9cfda" fontSize={12} />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  )
})

// ---------- Figure 5: firm average gap against comparable returns ----------
type FirmPoint = EssayData["mosFirm"]["points"][number] & { tag: string }
function FirmTip({ active, payload }: { active?: boolean; payload?: { payload: FirmPoint }[] }) {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <Tip title={p.name} hint="Select the dot to open the firm">
      <TipRow label="Margin of safety" value={signed(p.gap)} />
      <TipRow label="Comparable return, 6 months" value={signedPct(p.compReturn6m)} />
      <TipRow label="Companies in the snapshot" value={int(p.n)} />
    </Tip>
  )
}

export const FirmScatter = memo(function FirmScatter({ essay }: { essay: EssayData }) {
  const { points, stats } = essay.mosFirm
  const data = useMemo(() => {
    const byGap = [...points].sort((a, b) => a.gap - b.gap)
    const tagged = new Set([byGap[0]?.slug, byGap[byGap.length - 1]?.slug])
    return points.map((p): FirmPoint => ({ ...p, tag: tagged.has(p.slug) ? p.name : "" }))
  }, [points])
  // the least-squares line passes through the two means, which gives the intercept the data leaves out
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const intercept = mean(points.map((p) => p.compReturn6m)) - stats.slope * mean(points.map((p) => p.gap))
  const X = [-16, 50]
  const Y = [-30, 10]
  // keep the line inside the plot: stop where it would leave the top
  const x2 = Math.min(X[1], (Y[1] - intercept) / stats.slope)
  return (
    <div data-testid="essay-firm-scatter">
      <ChartContainer config={NO_CONFIG} className="aspect-auto h-[360px] w-full sm:h-[440px]">
        <ScatterChart margin={{ top: 18, right: 14, bottom: 26, left: 4 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis type="number" dataKey="gap" domain={X} ticks={[-10, 0, 10, 20, 30, 40, 50]} tickFormatter={(v: number) => signed(v, 0)} tickLine={false} axisLine={false} tick={AXIS} label={{ value: "Average margin of safety of the portfolio", position: "insideBottom", offset: -14, ...AXIS }} />
          <YAxis type="number" dataKey="compReturn6m" domain={Y} ticks={[-30, -20, -10, 0, 10]} tickFormatter={(v: number) => signedPct(v, 0)} tickLine={false} axisLine={false} tick={AXIS} width={48} />
          <ZAxis type="number" dataKey="n" range={[36, 260]} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.2)" />
          <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" />
          <ReferenceLine segment={[{ x: X[0], y: stats.slope * X[0] + intercept }, { x: x2, y: stats.slope * x2 + intercept }]} stroke={BRAND} strokeWidth={2} />
          <ChartTooltip cursor={false} content={<FirmTip />} />
          <Scatter data={data} fill={MARK} fillOpacity={0.5} stroke="#000" strokeWidth={1} isAnimationActive={false} cursor="pointer" onClick={(p: { payload?: FirmPoint }) => p.payload && open(href.firm(p.payload.slug))} activeShape={{ fill: "#fff", fillOpacity: 1, stroke: "#000", strokeWidth: 1.5 }}>
            <LabelList dataKey="tag" content={pointLabel((i) => ({ anchor: data[i].gap > 30 ? "end" : "middle" }))} />
          </Scatter>
        </ScatterChart>
      </ChartContainer>
      <Legend
        items={[
          { color: "rgba(213,218,227,0.7)", label: "One firm, larger with more companies" },
          { kind: "line", color: BRAND, label: `Fitted trend, r² ${stats.rSquared.toFixed(2)}` },
        ]}
      />
    </div>
  )
})

// ---------- Figure 6: which measure explains more ----------
const PREDICTOR_NAME: Record<string, string> = { "Margin of Safety": "Margin of safety", "Avg Opportunity": "Average opportunity", "Avg Durability": "Average durability" }
export const PredictorBars = memo(function PredictorBars({ essay }: { essay: EssayData }) {
  return (
    <ul data-testid="essay-predictors">
      {essay.predictors.map((p, i) => (
        <li key={p.label}>
          <RankBar label={PREDICTOR_NAME[p.label] ?? p.label} value={p.r2} max={1} valueText={p.r2.toFixed(2)} note={`Correlation with comparable returns ${signed(p.r, 2)}`} highlight={i === 0} />
        </li>
      ))}
    </ul>
  )
})

// ---------- Figure 7: three diversified portfolios, one dot per company ----------
const STRIP_BIN = 3
const STRIP_MIN = -51
const KIND_ORDER = ["software", "services", "other"]
type Dot = EssayData["sleeves"][number]["dots"][number] & { x: number; level: number }
function DotTip({ active, payload }: { active?: boolean; payload?: { payload: Dot }[] }) {
  const d = payload?.[0]?.payload
  if (!active || !d) return null
  return (
    <Tip title={d.name}>
      <TipRow label="Margin of safety" value={signed(d.margin)} />
      <TipRow label="Durability" value={d.d} />
      <TipRow label="Opportunity" value={d.o} />
      <TipRow label={d.vertical ?? "Sector not given"} value={KIND_LABEL[d.kind] ?? d.kind} swatch={KIND_COLOR[d.kind]} />
    </Tip>
  )
}

export const PortfolioStrips = memo(function PortfolioStrips({ essay }: { essay: EssayData }) {
  const narrow = useNarrow()
  const firms = useMemo(
    () =>
      essay.sleeves.map((f) => {
        const stacks = new Map<number, number>()
        const dots = [...f.dots]
          .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
          .map((d): Dot => {
            const bin = Math.floor((d.margin - STRIP_MIN) / STRIP_BIN)
            const level = stacks.get(bin) ?? 0
            stacks.set(bin, level + 1)
            return { ...d, x: STRIP_MIN + bin * STRIP_BIN + STRIP_BIN / 2, level: level + 0.5 }
          })
        return { ...f, dots, top: Math.max(...stacks.values()) }
      }),
    [essay],
  )
  const top = Math.max(...firms.map((f) => f.top))
  const r = narrow ? 2.7 : 3.6
  const step = r * 2 + 1.6
  return (
    <div className="space-y-7" data-testid="essay-strips">
      {firms.map((f) => (
        <div key={f.slug}>
          <p className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
            <a href={href.firm(f.slug)} className="rounded-sm font-medium text-white underline decoration-white/25 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
              {f.name}
            </a>
            <span className="text-[13px] text-muted-foreground tabular-nums">
              {plural(f.dots.length, "company", "companies")}, average {signed(f.avg)}
            </span>
          </p>
          <ChartContainer config={NO_CONFIG} className="aspect-auto w-full" style={{ height: top * step + 44 }}>
            <ScatterChart margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <XAxis type="number" dataKey="x" domain={[-52, 66]} ticks={[-40, -20, 0, 20, 40, 60]} tickFormatter={(v: number) => signed(v, 0)} tickLine={false} axisLine={{ stroke: "rgba(255,255,255,0.14)" }} tick={AXIS} />
              <YAxis type="number" dataKey="level" domain={[0, top]} hide />
              <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" />
              <ReferenceLine x={f.avg} stroke="rgba(255,255,255,0.6)" strokeDasharray="3 4" />
              <ChartTooltip cursor={false} content={<DotTip />} />
              {KIND_ORDER.map((kind) => (
                <Scatter
                  key={kind}
                  name={kind}
                  data={f.dots.filter((d) => d.kind === kind)}
                  fill={KIND_COLOR[kind]}
                  isAnimationActive={false}
                  shape={(p: { cx?: number; cy?: number }) => <circle cx={p.cx} cy={p.cy} r={r} fill={KIND_COLOR[kind]} />}
                  activeShape={(p: { cx?: number; cy?: number }) => <circle cx={p.cx} cy={p.cy} r={r + 1.5} fill={KIND_COLOR[kind]} stroke="#fff" strokeWidth={1.5} />}
                />
              ))}
            </ScatterChart>
          </ChartContainer>
        </div>
      ))}
      <Legend
        className="mt-0!"
        items={[...KIND_ORDER.map((k) => ({ color: KIND_COLOR[k], label: KIND_LABEL[k] })), { kind: "dash" as const, color: "rgba(255,255,255,0.6)", label: "Firm average" }]}
      />
    </div>
  )
})

// ---------- Figure 8: quadrant mix by firm ----------
const SPLIT_KEYS = ["star", "fortress", "hail", "cooked"] as const
type SplitRow = { slug: string; name: string; n: number } & Record<(typeof SPLIT_KEYS)[number], number>
function SplitTip({ active, payload }: { active?: boolean; payload?: { payload: SplitRow }[] }) {
  const r = payload?.[0]?.payload
  if (!active || !r) return null
  return (
    <Tip title={r.name} hint={`${plural(r.n, "company", "companies")} in the snapshot`}>
      {SPLIT_KEYS.map((k, i) => (
        <TipRow key={k} label={QUADRANTS[i]} value={`${r[k]} (${Math.round((r[k] / r.n) * 100)}%)`} swatch={QUAD_COLOR[QUADRANTS[i]]} />
      ))}
    </Tip>
  )
}

const SPLIT_FIRST = 20
export const FirmSplit = memo(function FirmSplit({ essay }: { essay: EssayData }) {
  const narrow = useNarrow()
  const [all, setAll] = useState(false)
  const rows = useMemo(() => essay.firmSplit.map((f): SplitRow => ({ slug: f.slug, name: f.name, n: f.n, star: f.quad[0], fortress: f.quad[1], hail: f.quad[2], cooked: f.quad[3] })), [essay])
  const shown = all ? rows : rows.slice(0, SPLIT_FIRST)
  return (
    <div data-testid="essay-firm-split">
      <Legend className="mt-0! mb-3" items={QUADRANTS.map((q) => ({ kind: "square" as const, color: QUAD_COLOR[q], label: q }))} />
      <ChartContainer config={NO_CONFIG} className="aspect-auto w-full" style={{ height: shown.length * 24 + 30 }}>
        <BarChart layout="vertical" data={shown} stackOffset="expand" margin={{ top: 0, right: 12, bottom: 0, left: 0 }} barCategoryGap={6}>
          <XAxis type="number" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis type="category" dataKey="name" width={narrow ? 122 : 186} tick={<NameTick max={narrow ? 17 : 30} />} tickLine={false} axisLine={false} interval={0} />
          <ChartTooltip cursor={{ fill: "rgba(255,255,255,0.06)" }} content={<SplitTip />} />
          {SPLIT_KEYS.map((k, i) => (
            <Bar key={k} dataKey={k} stackId="quadrants" fill={QUAD_COLOR[QUADRANTS[i]]} stroke="#000" strokeWidth={1} isAnimationActive={false} cursor="pointer" onClick={(d: { payload?: SplitRow }) => d.payload && open(href.firm(d.payload.slug))} />
          ))}
        </BarChart>
      </ChartContainer>
      {rows.length > SPLIT_FIRST && (
        <Button variant="outline" onClick={() => setAll((v) => !v)} aria-expanded={all} data-testid="split-toggle" className="mt-4 h-9 rounded-full border-[var(--line)] px-4 text-[13px] font-normal text-[#c9cfda] hover:text-white">
          {all ? `Show the first ${SPLIT_FIRST}` : `Show all ${rows.length} firms`}
        </Button>
      )}
    </div>
  )
})

// ---------- Figure 9: firm gap against what its sector mix alone would give ----------
type AlphaPoint = EssayData["alpha"][number] & { tag: string }
function AlphaTip({ active, payload }: { active?: boolean; payload?: { payload: AlphaPoint }[] }) {
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <Tip title={p.name} hint="Select the dot to open the firm">
      <TipRow label="Margin of safety" value={signed(p.total)} />
      <TipRow label="From its sector mix" value={signed(p.sectorBeta)} />
      <TipRow label="Beyond its sector mix" value={signed(p.alpha)} />
      <TipRow label="Companies in the snapshot" value={int(p.n)} />
    </Tip>
  )
}

export const SectorMixScatter = memo(function SectorMixScatter({ essay }: { essay: EssayData }) {
  const data = useMemo(() => {
    const byAlpha = [...essay.alpha].sort((a, b) => a.alpha - b.alpha)
    const tagged = new Set([byAlpha[0]?.slug, byAlpha[byAlpha.length - 1]?.slug])
    return essay.alpha.map((p): AlphaPoint => ({ ...p, tag: tagged.has(p.slug) ? p.name : "" }))
  }, [essay])
  return (
    <div data-testid="essay-sector-mix">
      <ChartContainer config={NO_CONFIG} className="aspect-auto h-[360px] w-full sm:h-[440px]">
        <ScatterChart margin={{ top: 18, right: 14, bottom: 26, left: 4 }}>
          <CartesianGrid stroke={GRID} />
          <XAxis type="number" dataKey="sectorBeta" domain={[-10, 40]} ticks={[-10, 0, 10, 20, 30, 40]} tickFormatter={(v: number) => signed(v, 0)} tickLine={false} axisLine={false} tick={AXIS} label={{ value: "Margin of safety its sector mix alone would give", position: "insideBottom", offset: -14, ...AXIS }} />
          <YAxis type="number" dataKey="total" domain={[-20, 50]} ticks={[-20, -10, 0, 10, 20, 30, 40, 50]} tickFormatter={(v: number) => signed(v, 0)} tickLine={false} axisLine={false} tick={AXIS} width={44} />
          <ZAxis type="number" dataKey="n" range={[36, 260]} />
          <ReferenceLine segment={[{ x: -10, y: -10 }, { x: 40, y: 40 }]} stroke={RULE} strokeDasharray="3 4" />
          <ChartTooltip cursor={false} content={<AlphaTip />} />
          <Scatter data={data} fill={MARK} fillOpacity={0.5} stroke="#000" strokeWidth={1} isAnimationActive={false} cursor="pointer" onClick={(p: { payload?: AlphaPoint }) => p.payload && open(href.firm(p.payload.slug))} activeShape={{ fill: "#fff", fillOpacity: 1, stroke: "#000", strokeWidth: 1.5 }}>
            <LabelList dataKey="tag" content={pointLabel((i) => ({ below: data[i].alpha < 0 }))} />
          </Scatter>
        </ScatterChart>
      </ChartContainer>
      <Legend
        items={[
          { color: "rgba(213,218,227,0.7)", label: "One firm, larger with more companies" },
          { kind: "dash", label: "Equal to its sector mix" },
        ]}
      />
    </div>
  )
})

/** A frame of the right height while the essay data loads, so the page does not jump when the charts arrive. */
export function FigureSkeleton({ className }: { className?: string }) {
  return <div className={`w-full animate-pulse rounded-lg bg-white/[0.04] ${className ?? ""}`} role="status" aria-label="Loading figure" />
}

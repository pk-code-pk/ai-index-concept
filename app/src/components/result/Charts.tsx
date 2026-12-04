import { memo, useMemo, useSyncExternalStore } from "react"
import { CartesianGrid, LabelList, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts"
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import type { IndexData, Quadrant } from "@/lib/index-data"

type Point = { d: number; o: number; score: number; label: string; quadrant: Quadrant | null } // null: plot the position without naming a quadrant

const AXIS = { fill: "#8d95a5", fontSize: 12 }
const quadConfig = {
  index: { label: "Index companies", color: "#ffffff" },
  you: { label: "This result", color: "var(--brand)" },
} satisfies ChartConfig

// True on phone-width screens. Dot sizes are in pixels, so a chart a third as wide needs smaller dots
// or the index turns into one grey blob.
const NARROW = "(max-width: 640px)"
const useNarrow = () =>
  useSyncExternalStore(
    (notify) => {
      const mq = matchMedia(NARROW)
      mq.addEventListener("change", notify)
      return () => mq.removeEventListener("change", notify)
    },
    () => matchMedia(NARROW).matches,
    () => false,
  )

// The visitor's own position: larger than any index dot, ringed in the page colour, with a slow pulse.
function YouDot({ cx, cy }: { cx?: number; cy?: number }) {
  if (cx === undefined || cy === undefined) return null
  return (
    <g data-testid="you-dot" style={{ pointerEvents: "none" }}>
      <circle className="dot-pulse" cx={cx} cy={cy} r={8} fill="none" stroke="var(--brand)" strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={17} fill="var(--brand)" fillOpacity={0.16} />
      <circle cx={cx} cy={cy} r={8} fill="var(--brand)" stroke="#000" strokeWidth={2.5} />
    </g>
  )
}

type TipRow = { d: number; o: number; score: number; count?: number; names?: string[]; label?: string }
function QuadTip({ active, payload }: { active?: boolean; payload?: { payload: TipRow }[] }) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  const more = (row.count ?? 0) - (row.names?.length ?? 0)
  return (
    <div className="max-w-[240px] rounded-lg border border-[var(--line)] bg-[#0e0f12] px-3 py-2 text-xs shadow-xl" data-testid="quad-tip">
      <p className="font-medium text-white">{row.label ?? row.names?.join(", ")}</p>
      {!row.label && more > 0 && <p className="text-muted-foreground">and {more} more at this position</p>}
      <p className="mt-1 text-muted-foreground tabular-nums">
        Durability {row.d.toFixed(1)}, opportunity {row.o.toFixed(1)}, AI score {row.score.toFixed(1)}
      </p>
    </div>
  )
}

export const QuadrantChart = memo(function QuadrantChart({ ix, point }: { ix: IndexData; point: Point }) {
  const areas: { name: Quadrant; x1: number; x2: number; y1: number; y2: number; pos: "insideTopLeft" | "insideTopRight" | "insideBottomLeft" | "insideBottomRight" }[] = [
    { name: "Fortress", x1: 0, x2: ix.medO, y1: ix.medD, y2: 100, pos: "insideTopLeft" },
    { name: "Star", x1: ix.medO, x2: 100, y1: ix.medD, y2: 100, pos: "insideTopRight" },
    { name: "Cooked", x1: 0, x2: ix.medO, y1: 0, y2: ix.medD, pos: "insideBottomLeft" },
    { name: "Hail Mary", x1: ix.medO, x2: 100, y1: 0, y2: ix.medD, pos: "insideBottomRight" },
  ]
  const narrow = useNarrow()
  return (
    <div data-testid="quadrant-chart">
      <ChartContainer config={quadConfig} className="mx-auto aspect-square max-h-[480px] w-full">
        <ScatterChart margin={{ top: 8, right: 8, bottom: 26, left: 4 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" />
          <XAxis type="number" dataKey="o" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} tick={AXIS} label={{ value: "Opportunity", position: "insideBottom", offset: -14, ...AXIS }} />
          <YAxis type="number" dataKey="d" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickLine={false} axisLine={false} tick={AXIS} width={44} label={{ value: "Durability", angle: -90, position: "insideLeft", offset: 12, ...AXIS }} />
          <ZAxis type="number" dataKey="count" range={narrow ? [5, 40] : [16, 130]} />
          {areas.map((a) => (
            <ReferenceArea
              key={a.name}
              x1={a.x1}
              x2={a.x2}
              y1={a.y1}
              y2={a.y2}
              stroke="none"
              fill="var(--brand)"
              fillOpacity={a.name === point.quadrant ? 0.07 : 0}
              label={{ value: a.name, position: a.pos, offset: 12, fill: a.name === point.quadrant ? "#ffffff" : "#6b7280", fontSize: 13, fontWeight: 500 }}
            />
          ))}
          <ReferenceLine x={ix.medO} stroke="rgba(255,255,255,0.3)" strokeDasharray="3 4" />
          <ReferenceLine y={ix.medD} stroke="rgba(255,255,255,0.3)" strokeDasharray="3 4" />
          <ChartTooltip cursor={false} content={<QuadTip />} />
          <Scatter name="index" data={ix.cells} fill="#ffffff" fillOpacity={0.3} isAnimationActive={false} activeShape={{ fill: "#ffffff", fillOpacity: 1, stroke: "#000", strokeWidth: 1.5 }} />
          <Scatter name="you" data={[{ d: point.d, o: point.o, score: point.score, count: 1, label: point.label }]} shape={<YouDot />} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-brand" />
          <span className="text-white">{point.label}</span>
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-white/40" />
          Index companies, larger where more share a position
        </li>
        <li className="flex items-center gap-2">
          <span className="h-px w-4 border-t border-dashed border-white/50" />
          Index medians ({ix.medD} durability, {ix.medO} opportunity)
        </li>
      </ul>
    </div>
  )
})

export const DistributionChart = memo(function DistributionChart({ ix, point, pct }: { ix: IndexData; point: Point; pct: number }) {
  const data = useMemo(() => {
    const first = Math.max(0, ix.hist.findIndex((n) => n > 0) - 2)
    const last = Math.min(100, ix.hist.findLastIndex((n) => n > 0) + 2)
    const at = Math.min(100, Math.floor(point.score))
    const lo = Math.min(first, at), hi = Math.max(last, at)
    return Array.from({ length: hi - lo + 1 }, (_, k) => {
      const bin = lo + k
      // null (not 0) off the highlighted bin, so the minimum bar height below applies to that bin only
      return { bin: String(bin), rest: bin === at ? null : ix.hist[bin], you: bin === at ? ix.hist[bin] : null, tag: bin === at ? point.label : "" }
    })
  }, [ix, point.score, point.label])
  return (
    <div data-testid="distribution-chart">
      <EvilBarChart
        data={data}
        config={{
          rest: { label: "Companies", colors: { dark: ["#3a3f4a"], light: ["#3a3f4a"] } },
          you: { label: "Companies at this score", colors: { dark: ["#4d8dff"], light: ["#4d8dff"] } },
        }}
        stackType="stacked"
        barRadius={2}
        barCategoryGap={1}
        animationType="none"
        chartProps={{ margin: { top: 28, right: 8, bottom: 0, left: 0 } }}
        className="aspect-auto h-[300px] w-full sm:h-[360px]"
      >
        <EvilBarChart.Grid stroke="rgba(255,255,255,0.06)" strokeDasharray="0" />
        <EvilBarChart.XAxis dataKey="bin" interval={9} tick={AXIS} />
        <EvilBarChart.YAxis tick={AXIS} width={40} />
        <EvilBarChart.Tooltip labelFormatter={(bin) => `AI score ${bin}.0 to ${bin}.9`} />
        <EvilBarChart.Bar dataKey="rest" />
        <EvilBarChart.Bar dataKey="you" barProps={{ dataKey: "you", minPointSize: ((_: unknown, i: number) => (data[i]?.you != null ? 10 : 0)) as unknown as number, children: <LabelList dataKey="tag" position="top" offset={10} fill="#ffffff" fontSize={12} fontWeight={500} /> }} />
      </EvilBarChart>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-[3px] bg-brand" />
          <span className="text-white">
            {point.label}: {pct}% of the index scores lower
          </span>
        </li>
        <li className="flex items-center gap-2">
          <span className="size-2.5 rounded-[3px] bg-[#3a3f4a]" />
          Companies per whole-number AI score
        </li>
      </ul>
    </div>
  )
})

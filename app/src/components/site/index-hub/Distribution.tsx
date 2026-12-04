import { memo, useMemo } from "react"
import { ReferenceLine } from "recharts"
import { EvilBarChart } from "@/components/evilcharts/charts/recharts-bar-chart"
import type { SiteStats } from "@/lib/site-data"

export type DistMetric = "score" | "d" | "o"
export const DIST_LABEL: Record<DistMetric, string> = { score: "AI score", d: "Durability", o: "Opportunity" }

const AXIS = { fill: "#8d95a5", fontSize: 12 }

type Bin = { bin: string; n: number }

/** Companies per value of one score. AI scores are grouped by whole number; durability and opportunity by the steps they are published in. */
function binsOf(stats: SiteStats, metric: DistMetric): { bins: Bin[]; step: number } {
  if (metric === "score") {
    const hist = stats.hist.score
    const first = Math.max(0, hist.findIndex((n) => n > 0) - 1)
    const last = Math.min(100, hist.findLastIndex((n) => n > 0) + 1)
    return { bins: Array.from({ length: last - first + 1 }, (_, k) => ({ bin: String(first + k), n: hist[first + k] })), step: 1 }
  }
  const step = metric === "d" ? 2 : 2.5
  const by = new Map<number, number>()
  for (const [d, o, count] of stats.cells) {
    const v = metric === "d" ? d : o
    by.set(v, (by.get(v) ?? 0) + count)
  }
  const lo = Math.min(...by.keys())
  const hi = Math.max(...by.keys())
  const bins: Bin[] = []
  for (let v = lo; v <= hi + 1e-9; v += step) bins.push({ bin: String(v), n: by.get(v) ?? 0 })
  return { bins, step }
}

/**
 * Histogram of one score across the index, with the index median marked and named. Bars are a neutral grey: the
 * chart has one series, and the page keeps its colours for the quadrants.
 */
export const Distribution = memo(function Distribution({ stats, metric }: { stats: SiteStats; metric: DistMetric }) {
  const median = metric === "score" ? stats.medScore : metric === "d" ? stats.medD : stats.medO
  const { bins, ticks, at } = useMemo(() => {
    const { bins } = binsOf(stats, metric)
    return {
      bins,
      ticks: bins.filter((b) => Number(b.bin) % 10 === 0).map((b) => b.bin),
      at: metric === "score" ? String(Math.floor(median)) : String(median),
    }
  }, [stats, metric, median])
  const words = DIST_LABEL[metric]
  return (
    <div data-testid="distribution" data-metric={metric}>
      <EvilBarChart
        data={bins}
        config={{ n: { label: "Companies", colors: { dark: ["#7b8392"], light: ["#7b8392"] } } }}
        barRadius={2}
        barCategoryGap={metric === "score" ? 1 : 2}
        animationType="none"
        chartProps={{ margin: { top: 26, right: 8, bottom: 0, left: 0 } }}
        className="aspect-auto h-[300px] w-full sm:h-[380px]"
      >
        <EvilBarChart.Grid stroke="rgba(255,255,255,0.06)" strokeDasharray="0" />
        <EvilBarChart.XAxis dataKey="bin" ticks={ticks} interval={0} tick={AXIS} />
        <EvilBarChart.YAxis tick={AXIS} width={40} />
        <EvilBarChart.Tooltip labelFormatter={(bin) => (metric === "score" ? `AI score ${bin}.0 to ${bin}.9` : `${words} ${bin}`)} />
        <EvilBarChart.Bar dataKey="n" />
        <ReferenceLine x={at} stroke="rgba(255,255,255,0.55)" strokeDasharray="3 4" label={{ value: `Median ${median}`, position: "top", offset: 10, fill: "#ffffff", fontSize: 12 }} />
      </EvilBarChart>
    </div>
  )
})

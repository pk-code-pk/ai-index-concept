import { useMemo } from "react"
import { RankBar, RankLegend, Section, int, signed } from "@/components/site"
import { Segmented } from "@/components/site/chart/Segmented"
import { href } from "@/lib/route"
import type { SiteStats, SiteVertical } from "@/lib/site-data"
import { cn } from "@/lib/utils"

export type RankMetric = "score" | "d" | "o" | "gap"
export type RankView = "top" | "all"
export const RANK_METRICS = [
  { value: "score", label: "AI score" },
  { value: "d", label: "Durability" },
  { value: "o", label: "Opportunity" },
  { value: "gap", label: "Margin" },
] as const
const TOP = 10
const LEDE: Record<RankMetric, string> = {
  score: "Median AI score of the companies in each sector.",
  d: "Median durability of the companies in each sector.",
  o: "Median opportunity of the companies in each sector.",
  gap: "Margin of safety: a sector's average durability minus its average opportunity. Above zero, the sector has more protection than upside left.",
}
const valueOf = (v: SiteVertical, metric: RankMetric) => (metric === "score" ? v.medScore : metric === "d" ? v.medD : metric === "o" ? v.medO : v.gap)

/** A ranking row for a value that can fall below zero: the bar grows left or right from a zero line. Same type and spacing as RankBar. */
function DivergingBar({ rank, label, note, value, min, max, reference, link, testId }: { rank: number; label: string; note: string; value: number; min: number; max: number; reference: number; link: string; testId: string }) {
  const at = (x: number) => ((Math.max(min, Math.min(max, x)) - min) / (max - min)) * 100
  const zero = at(0)
  const end = at(value)
  return (
    <a href={link} data-testid={testId} className="press -mx-3 block w-[calc(100%+1.5rem)] rounded-lg px-3 py-3 outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring">
      <span className="flex min-w-0 items-baseline gap-3">
        <span className="w-6 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums">{rank}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] text-white">{label}</span>
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground tabular-nums">{note}</span>
        </span>
        <span className="shrink-0 text-[15px] font-medium text-white tabular-nums" data-testid={`${testId}-value`}>
          {signed(value)}
        </span>
      </span>
      <span role="img" aria-label={`${label} ${signed(value)}, index average ${signed(reference)}`} className="relative mt-2.5 ml-9 block h-1 rounded-full bg-white/10">
        <span className="absolute inset-y-0 rounded-full bg-white" style={{ left: `${Math.min(zero, end)}%`, width: `${Math.abs(end - zero)}%` }} />
        <span aria-hidden="true" className="absolute -top-1 h-3 w-px bg-white/45" style={{ left: `${zero}%` }} />
        <span aria-hidden="true" className="absolute -top-1 h-3 w-px bg-[#8d95a5]" style={{ left: `${at(reference)}%` }} />
      </span>
    </a>
  )
}

/** All 27 sectors ranked by one figure, against the same figure for the whole index. Each row opens the sector. */
export function SectorRanking({ stats, verticals, metric, view, onMetric, onView }: { stats: SiteStats | null; verticals: SiteVertical[] | null; metric: RankMetric; view: RankView; onMetric: (next: RankMetric) => void; onView: (next: RankView) => void }) {
  const ranked = useMemo(() => (verticals ? [...verticals].sort((a, b) => valueOf(b, metric) - valueOf(a, metric)) : null), [verticals, metric])
  const rows = ranked ? (view === "all" ? ranked : ranked.slice(0, TOP)) : null
  const reference = stats ? (metric === "score" ? stats.medScore : metric === "d" ? stats.medD : metric === "o" ? stats.medO : Number((stats.meanD - stats.meanO).toFixed(1))) : null
  const refLabel = metric === "gap" ? "Index average" : "Index median"
  const total = verticals?.length ?? 27
  const perColumn = rows ? Math.ceil(rows.length / 2) : TOP / 2
  return (
    <Section id="sectors" title="Sector ranking" lede={LEDE[metric]} className="border-t-0">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented value={metric} options={RANK_METRICS} onChange={onMetric} label="Rank sectors by" testId="metric" />
        <Segmented
          value={view}
          options={[
            { value: "top", label: `Top ${TOP}` },
            { value: "all", label: `All ${total}` },
          ]}
          onChange={onView}
          label="How many sectors to show"
          testId="view"
          className="self-start"
        />
      </div>
      {reference !== null && (
        <div className="mb-2 flex flex-wrap items-center gap-x-6 gap-y-1">
          <RankLegend label={refLabel} value={metric === "gap" ? signed(reference) : reference} />
          {metric === "gap" && (
            <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <span aria-hidden="true" className="h-3 w-px bg-white/45" />
              Zero
            </p>
          )}
        </div>
      )}
      <ol className={cn("lg:grid lg:grid-flow-col lg:grid-cols-2 lg:gap-x-16")} style={{ gridTemplateRows: `repeat(${perColumn}, auto)` }} data-testid="sector-ranking" data-metric={metric} data-count={rows?.length ?? 0}>
        {rows
          ? rows.map((v, i) => (
              <li key={v.slug}>
                {metric === "gap" ? (
                  <DivergingBar rank={i + 1} label={v.name} note={`${int(v.n)} companies`} value={v.gap} min={-20} max={50} reference={reference ?? 0} link={href.sector(v.slug)} testId={`rank-${v.slug}`} />
                ) : (
                  <RankBar rank={i + 1} label={v.name} note={`${int(v.n)} companies`} value={valueOf(v, metric)} reference={reference !== null ? { value: reference, label: refLabel } : undefined} href={href.sector(v.slug)} testId={`rank-${v.slug}`} />
                )}
              </li>
            ))
          : Array.from({ length: TOP }, (_, i) => (
              <li key={i} className="py-3" aria-hidden="true">
                <span className="block h-5 w-40 animate-pulse rounded bg-white/[0.06]" />
                <span className="mt-6 block h-1 rounded-full bg-white/[0.06]" />
              </li>
            ))}
      </ol>
      {ranked && view === "top" && (
        <button type="button" onClick={() => onView("all")} data-testid="view-more" className="press mt-6 cursor-pointer rounded-sm text-sm text-white outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
          Show all {total} sectors
        </button>
      )}
    </Section>
  )
}

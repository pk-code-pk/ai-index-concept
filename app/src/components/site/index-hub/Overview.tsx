import { ArrowRightIcon } from "lucide-react"
import { Figure, Section, int } from "@/components/site"
import { Segmented } from "@/components/site/chart/Segmented"
import { DIST_LABEL, Distribution, type DistMetric } from "@/components/site/index-hub/Distribution"
import { Story } from "@/components/site/index-hub/Story"
import { href } from "@/lib/route"
import type { SiteStats } from "@/lib/site-data"

const DIST_OPTIONS = (["score", "d", "o"] as const).map((value) => ({ value, label: DIST_LABEL[value] }))
const LINK = "press inline-flex items-center gap-1.5 rounded-sm text-sm text-white outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
const TITLE: Record<DistMetric, string> = { score: "Companies at each whole-number AI score", d: "Companies at each durability score", o: "Companies at each opportunity score" }

/** The hub's first tab: the map telling the index in six steps, then the spread of one score. */
export function Overview({ stats, metric, onMetric, onOpen }: { stats: SiteStats | null; metric: DistMetric; onMetric: (next: DistMetric) => void; onOpen: (tab: "sectors" | "explorer") => void }) {
  const median = stats ? (metric === "score" ? stats.medScore : metric === "d" ? stats.medD : stats.medO) : null
  const mean = stats ? (metric === "score" ? stats.meanScore : metric === "d" ? stats.meanD : stats.meanO) : null
  return (
    <>
      <Section
        id="overview"
        title="The index in six steps"
        lede="Scroll, and the map picks out what each line is about."
        className="border-t-0 pb-0 sm:pb-0"
        action={
          <a href={href.chart()} className={LINK} data-testid="open-chart">
            Open the full chart
            <ArrowRightIcon className="size-3.5" />
          </a>
        }
      >
        <Story stats={stats} onOpen={onOpen} />
      </Section>
      <Section id="distribution" title="Spread of the scores" lede="How many companies sit at each value of one score, with the index median marked." action={<Segmented value={metric} options={DIST_OPTIONS} onChange={onMetric} label="Score to show" testId="dist" />}>
        <Figure
          title={TITLE[metric]}
          caption={metric === "score" ? undefined : `${DIST_LABEL[metric]} is published in steps of ${metric === "d" ? "2" : "2.5"}, so each bar is one step.`}
          note={
            stats && median !== null && mean !== null ? (
              <p className="tabular-nums" data-testid="distribution-note">
                Median {median}, mean {mean.toFixed(1)}, across {int(stats.scored)} scored companies. {int(stats.companies - stats.scored)} more are listed without a score.
              </p>
            ) : undefined
          }
        >
          {stats ? <Distribution stats={stats} metric={metric} /> : <div className="h-[300px] animate-pulse rounded-lg bg-white/[0.03] sm:h-[380px]" aria-label="Loading" />}
        </Figure>
      </Section>
    </>
  )
}

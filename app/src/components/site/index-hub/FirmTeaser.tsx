import { useMemo } from "react"
import { ArrowRightIcon } from "lucide-react"
import { RankBar, RankLegend, Section, int } from "@/components/site"
import { href } from "@/lib/route"
import type { SiteFirm, SiteStats } from "@/lib/site-data"

const MIN_SCORED = 10
const SHOWN = 5

/** A short look at the firms: the best average scores and the largest portfolios, with the full table one link away. */
export function FirmTeaser({ stats, firms }: { stats: SiteStats | null; firms: SiteFirm[] | null }) {
  const best = useMemo(() => (firms ? firms.filter((f) => f.avgScore !== null && f.scored >= MIN_SCORED).sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0)).slice(0, SHOWN) : null), [firms])
  const largest = useMemo(() => (firms ? [...firms].sort((a, b) => b.n - a.n).slice(0, SHOWN) : null), [firms])
  const mean = stats ? Number(stats.meanScore.toFixed(1)) : null
  const skeleton = Array.from({ length: SHOWN }, (_, i) => (
    <li key={i} className="py-3" aria-hidden="true">
      <span className="block h-5 w-40 animate-pulse rounded bg-white/[0.06]" />
      <span className="mt-6 block h-1 rounded-full bg-white/[0.06]" />
    </li>
  ))
  return (
    <Section
      id="firms"
      title="Firms"
      lede={stats ? `${int(stats.firms)} firms hold the ${int(stats.companies)} companies. ${int(stats.multiFirm)} companies have more than one sponsor and count for each of them.` : undefined}
      className="border-t-0"
      action={
        <a href={href.firms()} data-testid="all-firms" className="press inline-flex items-center gap-1.5 rounded-sm text-sm text-white outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
          All {stats ? int(stats.firms) : ""} firms
          <ArrowRightIcon className="size-3.5" />
        </a>
      }
    >
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div>
          <h3 className="text-[15px] font-medium text-white">Highest average AI score</h3>
          <p className="mt-1 text-sm text-muted-foreground">Firms with at least {MIN_SCORED} scored companies. Averages are Ciridae's.</p>
          <ol className="mt-4" data-testid="firms-best">
            {best
              ? best.map((f, i) => (
                  <li key={f.slug}>
                    <RankBar rank={i + 1} label={f.name} note={`${int(f.scored)} scored companies`} value={f.avgScore ?? 0} reference={mean !== null ? { value: mean, label: "Index average" } : undefined} href={href.firm(f.slug)} testId={`firm-${f.slug}`} />
                  </li>
                ))
              : skeleton}
          </ol>
          {mean !== null && <RankLegend label="Index average" value={mean.toFixed(1)} className="mt-3" />}
        </div>
        <div>
          <h3 className="text-[15px] font-medium text-white">Largest portfolios in the index</h3>
          <p className="mt-1 text-sm text-muted-foreground">Companies each firm leads or co-sponsors.</p>
          <ol className="mt-4" data-testid="firms-largest">
            {largest
              ? largest.map((f, i) => (
                  <li key={f.slug}>
                    <RankBar rank={i + 1} label={f.name} note={f.avgScore !== null ? `Average AI score ${f.avgScore.toFixed(1)}` : undefined} value={f.n} max={largest[0].n} valueText={int(f.n)} href={href.firm(f.slug)} testId={`firm-n-${f.slug}`} />
                  </li>
                ))
              : skeleton}
          </ol>
        </div>
      </div>
    </Section>
  )
}

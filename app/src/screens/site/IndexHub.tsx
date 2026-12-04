import { ArrowRightIcon } from "lucide-react"
import { PageHeader, SiteShell, SourceNote, StatRow, int, useQueryState } from "@/components/site"
import type { DistMetric } from "@/components/site/index-hub/Distribution"
import { Explorer } from "@/components/site/index-hub/Explorer"
import { FirmTeaser } from "@/components/site/index-hub/FirmTeaser"
import { HubTabs } from "@/components/site/index-hub/HubTabs"
import { Overview } from "@/components/site/index-hub/Overview"
import { RANK_METRICS, SectorRanking, type RankMetric, type RankView } from "@/components/site/index-hub/SectorRanking"
import { buttonVariants } from "@/components/ui/button"
import { href, type RouteOf } from "@/lib/route"
import { SOURCE, useSiteData } from "@/lib/site-data"
import { cn } from "@/lib/utils"

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "sectors", label: "Sectors" },
  { value: "firms", label: "Firms" },
  { value: "explorer", label: "Data explorer" },
] as const
type Tab = (typeof TABS)[number]["value"]
const LINK = "rounded-sm text-[#c9cfda] underline decoration-white/25 underline-offset-4 outline-none hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"

// The hub: headline figures, then four sections behind tabs. The open tab and every toggle and filter inside it
// live in the query, so each view is a link, reload keeps it and Back steps through the tabs.
export default function IndexHub({ route }: { route: RouteOf<"index"> }) {
  const [query, setQuery] = useQueryState(route)
  // "distribution" was a section of its own in the plan; it now sits in the overview, and old links still land there
  const tab: Tab = TABS.find((t) => t.value === query.s)?.value ?? "overview"
  const metric: RankMetric = RANK_METRICS.find((m) => m.value === query.metric)?.value ?? "score"
  const view: RankView = query.view === "all" ? "all" : "top"
  const stats = useSiteData("stats")
  const verticals = useSiteData("verticals", tab === "sectors")
  const firms = useSiteData("firms", tab === "firms")
  const companies = useSiteData("companies", tab === "explorer")
  const open = (next: Tab) => setQuery({ s: next === "overview" ? null : next, page: null }, { push: true })
  // the story's closing links open a tab from deep in the page: bring the tab bar back to the top of the screen
  const openFromStory = (next: Tab) => {
    open(next)
    requestAnimationFrame(() => {
      const bar = document.querySelector("[data-testid=hub-tabs]")
      if (bar) scrollTo({ top: bar.getBoundingClientRect().top + scrollY - 56, behavior: "instant" })
    })
  }
  const setMetric = (next: RankMetric | DistMetric) => setQuery({ metric: next === "score" ? null : next })

  return (
    <SiteShell current="index" title="AI Transformation Index" source={SOURCE.home}>
      <PageHeader
        title="AI Transformation Index"
        lede="Ciridae scores investor-backed companies on two things: how well the business holds up against AI, and how much AI upside it still has. This is the whole index, by company, firm and sector."
        asOf={stats?.asOf ?? null}
        action={
          <a href={href.essay()} data-testid="read-report" className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-2 rounded-full border-[var(--line)] px-4 text-sm font-normal text-white")}>
            Read the report
            <ArrowRightIcon className="size-4" />
          </a>
        }
      />
      <StatRow
        items={[
          { label: "Companies", value: stats?.companies ?? null, note: stats ? `${int(stats.scored)} scored` : undefined, href: href.companies(), testId: "stat-companies" },
          { label: "Firms", value: stats?.firms ?? null, href: href.firms(), testId: "stat-firms" },
          { label: "Sectors", value: stats?.verticals ?? null, note: stats ? `${int(stats.industries)} industries` : undefined, testId: "stat-sectors" },
          { label: "Median AI score", value: stats?.medScore ?? null, digits: 1, note: "out of 100", testId: "stat-median" },
        ]}
      />
      <p className="max-w-[78ch] py-7 text-[15px] leading-relaxed text-pretty text-muted-foreground sm:py-9" data-testid="score-primer">
        Durability is how well a business keeps its position and profit as AI spreads. Opportunity is how much it still stands to gain from AI. The AI score is the geometric mean of the two, from 0 to 100, so it is high only when both are.{" "}
        <a href={href.methodology()} className={LINK}>
          How the scores are built
        </a>
      </p>
      <HubTabs value={tab} tabs={TABS} onChange={open}>
        {tab === "overview" && <Overview stats={stats} metric={metric === "gap" ? "score" : metric} onMetric={setMetric} onOpen={openFromStory} />}
        {tab === "sectors" && <SectorRanking stats={stats} verticals={verticals?.all ?? null} metric={metric} view={view} onMetric={setMetric} onView={(next) => setQuery({ view: next === "all" ? "all" : null })} />}
        {tab === "firms" && <FirmTeaser stats={stats} firms={firms?.all ?? null} />}
        {tab === "explorer" && <Explorer stats={stats} data={companies} query={query} setQuery={setQuery} />}
      </HubTabs>
      {tab !== "explorer" && <SourceNote href={SOURCE.home} className="mt-2" />}
    </SiteShell>
  )
}

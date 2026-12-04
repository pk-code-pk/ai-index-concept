import { memo, useCallback, type ComponentProps, type ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
import { Figure, PageHeader, Section, SiteShell, SourceNote, int, signed, signedPct, useQueryState } from "@/components/site"
import { ReportLayout, useChapters, type Chapter } from "@/components/site/essay/ChapterNav"
import { GapStory, storySteps, useStoryMode } from "@/components/site/essay/GapStory"
import { Reveal } from "@/components/Reveal"
import { FigureSkeleton, FirmScatter, FirmSplit, MarginScatter, PortfolioStrips, PredictorBars, QuadrantMap, QuintileTimeline, SectorGap, SectorMixScatter } from "@/components/site/essay/figures"
import { Fn, FootnoteList } from "@/components/site/essay/Footnotes"
import { buttonVariants } from "@/components/ui/button"
import { href, type RouteOf } from "@/lib/route"
import { QUADRANTS, SOURCE, longDate, useSiteData, type EssayData, type SiteStats } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// The report page for Ciridae's essay "On Transformation". The words here are ours: a short summary of each part
// and the essay's charts rebuilt from the series Ciridae published with it. The essay itself is one link away.

const CHAPTERS: Chapter[] = [
  { id: "findings", label: "Key findings" },
  { id: "scores", label: "Two scores and the gap between them", number: "1" },
  { id: "firms", label: "Firm by firm", number: "2" },
  { id: "why-now", label: "Why now", number: "3" },
  { id: "notes", label: "Notes" },
]

// Stated in the essay's text, not carried in its chart data.
const ESSAY_FUNDS = 147
const R2_DURABILITY_ALONE = 0.29
const R2_OPPORTUNITY_ALONE = 0.23
const COWORK_LAUNCH = "2026-01-12"

const NOTES = href.essay("notes")
const TEXT = "max-w-[760px]"
const P = "max-w-[68ch] text-[17px] leading-[1.65] text-pretty text-[#c9cfda]"
const LINK = "rounded-sm text-[#c9cfda] underline decoration-white/25 underline-offset-4 outline-none hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"

const numbered = (n: string, text: string) => (
  <>
    <span className="mr-3 font-normal text-muted-foreground tabular-nums">{n}</span>
    {text}
  </>
)

/** A numbered figure that fades in once, the first time it is scrolled to. */
function Fig(props: ComponentProps<typeof Figure>) {
  return (
    <Reveal>
      <Figure {...props} />
    </Reveal>
  )
}

function Original({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a href={SOURCE.essay} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <ArrowUpRightIcon className="size-3.5 shrink-0" />
    </a>
  )
}

function Findings({ essay }: { essay: EssayData | null }) {
  if (!essay) {
    return (
      <div className="space-y-6" aria-label="Loading findings">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-white/[0.04]" />
        ))}
      </div>
    )
  }
  const q = essay.quadrants
  const sectors = essay.mosByVertical
  const top = sectors.slice(0, 3)
  const bottom = sectors.slice(-3).reverse()
  const end = essay.timeline.series.map((s) => s[s.length - 1])
  const rest = end.slice(0, 4)
  const names = (rows: typeof sectors) => rows.map((r) => `${r.name} (${signed(r.gap)})`)
  const list = (xs: string[]) => `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`
  const items: { lead: string; body: ReactNode }[] = [
    {
      lead: "Durability and opportunity pull against each other.",
      body: `The physical assets, licences and hands-on work that shield a business from AI also leave AI less to improve. Only ${int(q.quad[0])} of ${int(q.n)} companies sit at or above the median on both.`,
    },
    {
      lead: "The gap between the two scores tracks how public peers traded.",
      body: `Durability minus opportunity, which the essay calls the margin of safety, explains about a third of the spread in six month comparable returns (r² ${essay.mosCompany.regression.r2.toFixed(2)}). That is more than durability alone (${R2_DURABILITY_ALONE}) or opportunity alone (${R2_OPPORTUNITY_ALONE}).`,
    },
    {
      lead: "Averaged over a whole portfolio, the link is much tighter.",
      body: `Across ${essay.mosFirm.stats.n} firms the average gap explains ${Math.round(essay.mosFirm.stats.rSquared * 100)}% of the spread in average comparable returns, a correlation of ${essay.mosFirm.stats.corr.toFixed(2)}.`,
    },
    {
      lead: "Sector decides most of it.",
      body: `${list(names(top))} have the widest positive gaps. ${list(names(bottom))} sit at the other end, where opportunity runs ahead of durability.`,
    },
    {
      lead: "Markets have marked down the businesses with the most to gain.",
      body: `Public peers of the highest opportunity fifth ended the period ${signedPct(end[4], 0)}, while the other four fifths ended between ${signedPct(Math.min(...rest), 0)} and ${signedPct(Math.max(...rest), 0)}. The essay argues that some of those marked-down companies will rebuild themselves with AI, and that this is where owners should look.`,
    },
  ]
  return (
    <ol className="border-t border-[var(--hairline)]" data-testid="key-findings">
      {items.map((it, i) => (
        <li key={i} className="flex gap-4 border-b border-[var(--hairline)] py-5 last:border-b-0 last:pb-0 sm:gap-6">
          <span className="w-4 shrink-0 pt-0.5 text-sm text-muted-foreground tabular-nums">{i + 1}</span>
          <p className="max-w-[64ch] text-base leading-relaxed text-pretty text-[#aab1bf]">
            <span className="font-medium text-white">{it.lead}</span> {it.body}
          </p>
        </li>
      ))}
    </ol>
  )
}

const EssayBody = memo(function EssayBody({ essay, stats }: { essay: EssayData | null; stats: SiteStats | null }) {
  const liveSplit = stats ? stats.quad.map((n) => int(n)).join(", ") : null
  const first = essay?.timeline.dates[0]
  const last = essay?.timeline.dates[essay.timeline.dates.length - 1]
  const thoma = essay?.firmSplit.find((f) => f.slug === "thoma-bravo")
  const smallest = essay ? Math.min(...essay.mosFirm.points.map((p) => p.n)) : null
  const story = useStoryMode()
  return (
    <>
      <Section
        id="findings"
        title="Key findings"
        className={cn(TEXT, "border-t-0 pt-8 sm:pt-10 lg:pt-0")}
        lede={
          <>
            The essay was written on a snapshot of {essay ? int(essay.quadrants.n) : "5,425"} companies across {ESSAY_FUNDS} funds. The live index on this site now has {stats ? int(stats.companies) : "more"} companies and {stats ? int(stats.firms) : "more"} firms, so counts on this page will not match the other pages.
            <Fn n={1} href={NOTES} />
          </>
        }
      >
        <Findings essay={essay} />
      </Section>

      <Section id="scores" title={numbered("1", "Two scores and the gap between them")}>
        <p className={P}>
          Ciridae rates each company on two things: whether its position survives what AI does to its industry (durability), and how much AI could still improve the business from where it stands (opportunity). Across the snapshot the two move in opposite directions. Subtract one from the other and you get a single number, the margin of safety, that lines up with how each company's public comparables traded over six months.
          <Fn n={2} href={NOTES} /> The essay reads that as investors paying for safety and discounting the companies with the most room to change.
        </p>
        {essay && story ? (
          <div className="mt-6" data-testid="story-wrap">
            <GapStory
              essay={essay}
              note={(scene) =>
                scene === 4 ? (
                  <>
                    The trend is fitted to the ungrouped companies.
                    <Fn n={3} href={NOTES} /> A link between a score and peers' share prices does not show that one caused the other.
                  </>
                ) : (
                  <>
                    Counts are the essay's.
                    <Fn n={1} href={NOTES} />{" "}
                    <a href={href.chart()} className={LINK}>
                      Open the current map
                    </a>
                  </>
                )
              }
            />
          </div>
        ) : (
          <div className={cn(TEXT, "mt-12 space-y-16")}>
            {essay && (
              <div className="space-y-5">
                {storySteps(essay)
                  .slice(0, 3)
                  .map((st, i) => (
                    <p key={i} className={P}>
                      <span className="font-medium text-white">{st.title}.</span> {st.body}
                    </p>
                  ))}
              </div>
            )}
          <Fig
            number="1"
            title="Few companies are both durable and full of opportunity"
            caption={`Every company in the essay's snapshot by durability and opportunity, split at the medians (${essay?.thresholds.d ?? 66} and ${essay?.thresholds.o ?? 52.5}). Larger dots hold more companies.`}
            note={
              <>
                Counts are the essay's.
                <Fn n={1} href={NOTES} /> {liveSplit ? `The live index splits ${liveSplit} in the same order. ` : ""}
                <a href={href.chart()} className={LINK}>
                  Open the current map
                </a>
              </>
            }
          >
            {essay ? <QuadrantMap essay={essay} /> : <FigureSkeleton className="mx-auto aspect-square max-w-[560px]" />}
          </Fig>
            {essay && (
              <div className="space-y-5">
                {storySteps(essay)
                  .slice(3, 5)
                  .map((st, i) => (
                    <p key={i} className={P}>
                      <span className="font-medium text-white">{st.title}.</span> {st.body}
                    </p>
                  ))}
              </div>
            )}

          <Fig
            number="2"
            title="A wider gap went with better comparable returns"
            caption={`${essay ? int(essay.mosCompany.points.length) : "5,420"} companies by margin of safety and the average six month return of their public comparables. Each point of gap goes with about ${essay ? essay.mosCompany.regression.slope.toFixed(2) : "0.42"} points of return.`}
            note={
              <>
                Companies are grouped into cells of 4 points by 5 points for drawing; the trend is fitted to the ungrouped companies.
                <Fn n={3} href={NOTES} /> A link between a score and peers' share prices does not show that one caused the other.
              </>
            }
          >
            {essay ? <MarginScatter essay={essay} /> : <FigureSkeleton className="h-[360px] sm:h-[440px]" />}
          </Fig>

          </div>
        )}
        <div className={cn(TEXT, "mt-16 space-y-16")}>
          <Fig
            number="3"
            title="Peers of the highest opportunity companies fell furthest"
            caption={`Cumulative return of public comparables, grouped into fifths by opportunity score, ${first ? longDate(first) : "August 28, 2025"} to ${last ? longDate(last) : "March 6, 2026"}. The marker is the Claude Cowork launch on ${longDate(COWORK_LAUNCH)}.`}
            note={
              <>
                The file labels the groups only as opportunity quintiles and does not say how each listed company was assigned one.
                <Fn n={4} href={NOTES} />
              </>
            }
          >
            {essay ? <QuintileTimeline essay={essay} marker={COWORK_LAUNCH} /> : <FigureSkeleton className="h-[320px] sm:h-[400px]" />}
          </Fig>

          <Fig
            number="4"
            title="The gap by sector"
            caption={`Average durability minus average opportunity for the ${essay?.mosByVertical.length ?? 26} sectors in the essay's data, widest first.`}
            note={
              <>
                Utilities, the smallest sector, is not in the essay's series. Averages are from the essay's snapshot and differ a little from today's.{" "}
                <a href={href.index({ s: "sectors" })} className={LINK}>
                  See the sectors ranked on current data
                </a>
              </>
            }
          >
            {essay ? <SectorGap essay={essay} /> : <FigureSkeleton className="h-[710px]" />}
          </Fig>
        </div>
      </Section>

      <Section id="firms" title={numbered("2", "Firm by firm")} className={TEXT}>
        <p className={P}>
          Averaging across each portfolio turns a loose company-level pattern into a tight one. Firms whose holdings are more durable than they are improvable saw their comparables hold up; firms weighted to software and financial services saw them fall. Most of that follows from which sectors a firm buys in, and even one large diversified portfolio holds companies at both extremes.
        </p>
        <div className="mt-12 space-y-16">
          <Fig
            number="5"
            title="Firms with a wider average gap had steadier comparables"
            caption={`${essay?.mosFirm.stats.n ?? 95} firms by the average margin of safety of their portfolio and the average six month return of its public comparables. Correlation ${essay ? essay.mosFirm.stats.corr.toFixed(2) : "0.85"}.`}
            note={
              <>
                Both axes are simple averages across a firm's companies in the snapshot.
                <Fn n={5} href={NOTES} />
              </>
            }
          >
            {essay ? <FirmScatter essay={essay} /> : <FigureSkeleton className="h-[360px] sm:h-[440px]" />}
          </Fig>

          <Fig
            number="6"
            title="The gap explains more than either score alone"
            caption="Share of the firm-level spread in comparable returns that each measure explains (r², out of 1)."
            note={`At company level the same comparison is much weaker: ${essay ? essay.mosCompany.regression.r2.toFixed(2) : "0.33"} for the gap, ${R2_DURABILITY_ALONE} for durability and ${R2_OPPORTUNITY_ALONE} for opportunity, as the essay states.`}
          >
            {essay ? <PredictorBars essay={essay} /> : <FigureSkeleton className="h-[210px]" />}
          </Fig>

          <Fig
            number="7"
            title="One portfolio, both extremes"
            caption="Each dot is one company held by three large diversified firms, placed by its margin of safety and stacked where several share a value."
            note="The essay leaves one KKR holding out of this figure as an outlier. The three business kinds are Ciridae's grouping."
          >
            {essay ? <PortfolioStrips essay={essay} /> : <FigureSkeleton className="h-[520px]" />}
          </Fig>

          <Fig
            number="8"
            title="How portfolios split across the four quadrants"
            caption={`Share of each firm's companies in each quadrant for ${essay?.firmSplit.length ?? 50} firms, ordered by share of Stars.`}
            note={
              <>
                Each bar covers the firm's whole portfolio in the essay's snapshot, so totals can be lower than on today's firm pages{thoma ? ` (Thoma Bravo: ${thoma.n} here)` : ""}.
                <Fn n={6} href={NOTES} />
              </>
            }
          >
            {essay ? <FirmSplit essay={essay} /> : <FigureSkeleton className="h-[510px]" />}
          </Fig>

          <Fig
            number="9"
            title="Most of a firm's gap comes from its sector mix"
            caption="Each firm's margin of safety (vertical) against the margin its sector mix alone would give (horizontal). Firms above the dashed line hold companies with a wider gap than their sectors' average."
            note={
              <>
                The split between sector mix and the remainder is Ciridae's, taken as published.
                <Fn n={7} href={NOTES} />
              </>
            }
          >
            {essay ? <SectorMixScatter essay={essay} /> : <FigureSkeleton className="h-[360px] sm:h-[440px]" />}
          </Fig>
        </div>
      </Section>

      <Section id="why-now" title={numbered("3", "Why now")} className={TEXT}>
        <p className={P}>
          The essay closes on timing. With public investors retreating to durable businesses, it argues the better opening is in companies that score high on opportunity, the Stars and the Hail Marys, including in the categories that look most exposed: marketplaces, brokers, consultancies and software platforms. Its claim is that owners who can rebuild a business, which is what private equity is set up to do, can turn that exposure into an advantage.
        </p>
        <p className={cn(P, "mt-5")}>This part is argument, not measurement, and it carries no figure. It is best read in Ciridae's own words.</p>
        <div className="mt-10 flex flex-col gap-5 rounded-xl border border-[var(--line)] p-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7" data-testid="read-original">
          <div className="min-w-0">
            <p className="text-[17px] font-medium text-white">Read the original essay</p>
            <p className="mt-1.5 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">On Transformation, by Ciridae, published {essay ? longDate(essay.published) : "March 18, 2026"} on ai-transformation.fyi.</p>
          </div>
          <Original className={cn(buttonVariants(), "h-10 shrink-0 gap-1.5 self-start rounded-full px-5 text-sm sm:self-auto")}>Read the essay</Original>
        </div>
      </Section>

      <Section id="notes" title="Notes" className={TEXT}>
        <FootnoteList
          href={NOTES}
          notes={[
            <>
              The essay's charts use its own snapshot: {essay ? int(essay.quadrants.n) : "5,425"} companies across {ESSAY_FUNDS} funds, as its text states. The live index on this site has {stats ? int(stats.companies) : "more"} companies and {stats ? int(stats.firms) : "more"} firms{stats ? `, fetched ${longDate(stats.asOf)}` : ""}. The quadrant counts in order are {QUADRANTS.join(", ")}.
            </>,
            <>A company's comparable return is the simple average six month price move of the public companies Ciridae matched to it. Firm figures average those across the portfolio. They are not the returns of the private companies themselves.</>,
            <>The company scatter has {essay ? int(essay.mosCompany.points.length) : "5,420"} points, {essay ? essay.quadrants.n - essay.mosCompany.points.length : 5} fewer than the snapshot: those companies have no comparable return in the data.</>,
            <>
              The quintile series is published with Ciridae's comparables data, not in the essay's chart file. It has {essay?.timeline.dates.length ?? 131} trading days and starts every group at zero on {first ? longDate(first) : "August 28, 2025"}.
            </>,
            <>
              The firm-level figures cover {essay?.mosFirm.stats.n ?? 95} of the {ESSAY_FUNDS} funds. The smallest of them has {smallest ?? 20} companies in the snapshot, so smaller portfolios appear to have been left out; the data does not state the cut-off.
            </>,
            <>
              The published series behind Figure 8 is named for software, but its totals match each firm's whole portfolio in Figures 5 and 9, and its original title describes a portfolio split, so we label it as the whole portfolio. The data file carries {essay?.firmSplit.length ?? 50} firms.
            </>,
            <>The sector baseline and the remainder in Figure 9 add up to the firm's margin of safety. The essay's text does not walk through this figure or describe how the baseline is built, so read the split as Ciridae's estimate.</>,
          ]}
        />
        <SourceNote href={SOURCE.essay} label="the original essay" className="mt-10">
          The argument and the numbers are Ciridae's. The summaries on this page are ours. Read
        </SourceNote>
      </Section>
    </>
  )
})

export default function Essay({ route }: { route: RouteOf<"essay"> }) {
  const essay = useSiteData("essay")
  const stats = useSiteData("stats")
  const [query, setQuery] = useQueryState(route)
  const write = useCallback((id: string | null) => setQuery({ s: id }), [setQuery])
  const { active, jump } = useChapters(CHAPTERS, query.s, write, !!essay)
  const nav = { chapters: CHAPTERS, active, onJump: jump, hrefFor: (id: string) => href.essay(id === CHAPTERS[0].id ? undefined : id), label: "Chapters" }
  return (
    <SiteShell current="essay" title="On Transformation" source={SOURCE.essay}>
      <PageHeader
        title="On Transformation"
        lede="A reader's guide to Ciridae's essay on what AI is doing to investor-backed companies: its findings in our words, and its charts rebuilt from the data Ciridae published with it."
        stamp={`Original essay by Ciridae, published ${essay ? longDate(essay.published) : "March 18, 2026"}`}
        action={<Original className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-full border-[var(--line)] px-4 text-sm font-normal text-white")}>Read the original essay</Original>}
      />
      <ReportLayout
        nav={nav}
        footer={
          <Original className="inline-flex items-center gap-1 rounded-sm text-[13px] text-muted-foreground underline decoration-white/20 underline-offset-4 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring">Original essay</Original>
        }
      >
        <EssayBody essay={essay} stats={stats} />
      </ReportLayout>
    </SiteShell>
  )
}

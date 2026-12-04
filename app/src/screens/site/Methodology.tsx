import { memo, useCallback, useMemo, type ReactNode } from "react"
import { PageHeader, Section, SiteShell, SourceNote, f1, int, plural, useQueryState } from "@/components/site"
import { ReportLayout, useChapters, type Chapter } from "@/components/site/essay/ChapterNav"
import { BalanceDemo } from "@/components/site/methodology/BalanceDemo"
import { ScoreInstrument, type Preset } from "@/components/site/methodology/ScoreInstrument"
import { usePublic } from "@/components/site/comps/usePublic"
import { ANCHORS, QUESTIONS } from "@/lib/assessment"
import { DEFAULTS, estimate, money } from "@/lib/estimator"
import { href, type RouteOf } from "@/lib/route"
import { QUADRANTS, SOURCE, SUB_CODES, companyBySlug, longDate, percentileOf, useSiteData, type CompaniesData, type ScoredCompany, type SiteStats, type SubScoresData } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// How the scores work, in our own words. Part one is Ciridae's framework; part two is what this app adds on
// top of it and how far each addition can be trusted. Ciridae's own definitions are one link away.

const CHAPTERS: Chapter[] = [
  { id: "forces", label: "Two forces" },
  { id: "factors", label: "Nine factors" },
  { id: "score", label: "The AI score" },
  { id: "quadrants", label: "Medians and quadrants" },
  { id: "percentile", label: "Percentile and gap" },
  { id: "build", label: "Build a score" },
  { id: "self", label: "Self-assessment", group: "What this app adds" },
  { id: "public", label: "Public companies" },
  { id: "profit", label: "Profit estimate" },
  { id: "limits", label: "Limits" },
]

const EXAMPLE_SLUG = "planet-dds"
const TEXT = "max-w-[760px]"
const P = "max-w-[68ch] text-[17px] leading-[1.65] text-pretty text-[#c9cfda]"
const LINK = "rounded-sm text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"
const BANDS = [
  ["1 to 2", "Works strongly against the company"],
  ["3 to 4", "Works against it"],
  ["5 to 6", "Mixed"],
  ["7 to 8", "Works in its favour"],
  ["9 to 10", "Works strongly in its favour"],
]

function Formula({ children, label }: { children: ReactNode; label: string }) {
  return (
    <p role="math" aria-label={label} className="my-8 border-y border-[var(--hairline)] py-7 text-center font-heading text-[22px] leading-snug tracking-[-0.02em] text-white sm:text-[28px]">
      {children}
    </p>
  )
}

function Rows({ rows, className }: { rows: { term: ReactNode; detail: ReactNode; value?: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("border-t border-[var(--hairline)]", className)}>
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-1 border-b border-[var(--hairline)] py-4 sm:grid-cols-[200px_minmax(0,1fr)_auto]">
          <dt className="text-[15px] font-medium text-white">{r.term}</dt>
          <dd className="col-span-2 row-start-2 text-[15px] leading-relaxed text-[#aab1bf] sm:col-span-1 sm:row-start-auto">{r.detail}</dd>
          {r.value !== undefined && <dd className="col-start-2 row-start-1 text-right text-[15px] font-medium text-white tabular-nums sm:col-start-3">{r.value}</dd>}
        </div>
      ))}
    </dl>
  )
}

function Factors({ dim }: { dim: "D" | "O" }) {
  return (
    <ol className="border-t border-[var(--hairline)]">
      {QUESTIONS.filter((q) => q.dim === dim).map((q) => (
        <li key={q.code} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-b border-[var(--hairline)] py-4">
          <span className="text-sm leading-6 text-muted-foreground tabular-nums">{q.code}</span>
          <span>
            <span className="block text-[15px] leading-6 font-medium text-white">{q.indexName}</span>
            <span className="mt-0.5 block text-[15px] leading-relaxed text-[#aab1bf]">{q.q}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

function Example({ companies, stats, subs }: { companies: CompaniesData | null; stats: SiteStats | null; subs: SubScoresData | null }) {
  const pick = companies ? (companyBySlug(companies, EXAMPLE_SLUG) ?? companies.scored[0]) : null
  const c = pick && pick.d !== null && pick.o !== null && pick.score !== null ? { ...pick, d: pick.d, o: pick.o, score: pick.score } : null
  if (!c || !stats) return <div className="h-[168px] animate-pulse rounded-xl bg-white/[0.04]" role="status" aria-label="Loading a worked example" />
  const product = c.d * c.o
  const r = subs?.get(c.slug) ?? null
  const dRatings = r ? SUB_CODES.slice(0, 5).map((k) => r[k]) : null
  const oRatings = r ? SUB_CODES.slice(5).map((k) => r[k]) : null
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
  return (
    <div className="rounded-xl border border-[var(--line)] p-5 sm:p-6" data-testid="worked-example">
      <p className="text-[15px] text-[#c9cfda]">
        A real one:{" "}
        <a href={href.company(c.slug)} className={LINK}>
          {c.name}
        </a>
        , held by {c.firm.name}.
      </p>
      <ol className="mt-4 space-y-2 text-[15px] leading-relaxed text-[#aab1bf] tabular-nums">
        {dRatings && oRatings ? (
          <>
            <li>
              Ciridae's five durability ratings are {dRatings.join(", ")}. They add up to {sum(dRatings)}; the average is {(sum(dRatings) / 5).toFixed(1)}, so durability is <span className="text-white">{c.d}</span>.
            </li>
            <li>
              Its four opportunity ratings are {oRatings.join(", ")}. They add up to {sum(oRatings)}; the average is {(sum(oRatings) / 4).toFixed(2).replace(/0$/, "")}, so opportunity is <span className="text-white">{c.o}</span>.
            </li>
          </>
        ) : (
          <li>
            Ciridae rates it <span className="text-white">{c.d}</span> for durability and <span className="text-white">{c.o}</span> for opportunity.
          </li>
        )}
        <li>
          Multiply them: {c.d} × {c.o} = <span className="text-white">{product.toLocaleString("en-US")}</span>.
        </li>
        <li>
          Take the square root: <span className="text-white">{Math.sqrt(product).toFixed(1)}</span>. Ciridae publishes {f1(c.score)}.
        </li>
        <li>
          Against the medians that makes it a <span className="text-white">{c.quadrant}</span> on this site, above {percentileOf(c.score, stats)}% of the index.
        </li>
      </ol>
    </div>
  )
}

/** Four real companies with very different shapes, one per quadrant, plus the worked example. Chosen from the data, not by hand. */
function pickPresets(companies: CompaniesData | null, subs: SubScoresData | null): Preset[] {
  if (!companies || !subs) return []
  const ratingsOf = (slug: string) => {
    const r = subs.get(slug)
    const ratings = r ? SUB_CODES.map((k) => r[k]) : null
    // a rating of 0 is outside the 1 to 10 scale the sliders use, so such a company is not offered
    return ratings && ratings.every((x) => x >= 1 && x <= 10) ? ratings : null
  }
  const example = companyBySlug(companies, EXAMPLE_SLUG)
  const out: Preset[] = []
  const add = (quadrant: string, value: (c: ScoredCompany) => number) => {
    const ranked = companies.scored.filter((c) => c.quadrant === quadrant && c.slug !== example?.slug).sort((x, y) => value(y) - value(x))
    for (const c of ranked) {
      const ratings = ratingsOf(c.slug)
      if (!ratings) continue
      out.push({ slug: c.slug, name: `${c.name}, a ${c.quadrant}`, ratings })
      return
    }
  }
  add("Star", (c) => c.score)
  add("Fortress", (c) => c.d - c.o)
  add("Hail Mary", (c) => c.o - c.d)
  add("Cooked", (c) => -c.score)
  const er = example && ratingsOf(example.slug)
  if (example && er) out.push({ slug: example.slug, name: `${example.name}, the example above`, ratings: er })
  return out
}

const Body = memo(function Body({ stats, companies, subs }: { stats: SiteStats | null; companies: CompaniesData | null; subs: SubScoresData | null }) {
  const presets = useMemo(() => pickPresets(companies, subs), [companies, subs])
  const pub = usePublic()
  const medD = stats?.medD ?? 66
  const medO = stats?.medO ?? 52.5
  const quads: { rule: string }[] = [{ rule: "At or above both medians" }, { rule: "Durability at or above its median, opportunity below" }, { rule: "Opportunity at or above its median, durability below" }, { rule: "Below both medians" }]
  const sample = { ...DEFAULTS, rev: 40, head: 220 }
  const est = estimate(sample)
  // the count of private companies used for calibration is stated in the file's method line
  const anchored = pub ? Number(/(\d+) comparable private/.exec(pub.method)?.[1] ?? 0) || null : null
  return (
    <>
      <Section id="forces" title="Two forces" className={cn(TEXT, "border-t-0 pt-8 sm:pt-10 lg:pt-0")}>
        <p className={P}>Ciridae asks two separate questions of every company in the index, and answers each with a score out of 100.</p>
        <Rows
          className="mt-8"
          rows={[
            { term: "Durability", detail: "Will the business still hold its customers and its profit once AI has reshaped its industry? High scores go to companies protected by things AI cannot route around: physical work, regulation, systems that customers are built into." },
            { term: "Opportunity", detail: "How much better could the business get by using AI itself, starting from where it is today? High scores go to companies whose work is mostly information and judgment, where AI can change cost, speed or what is sold." },
          ]}
        />
        <p className={cn(P, "mt-8")}>The two are scored independently. A company can be safe with little to gain, or have a great deal to gain and be exposed.</p>
      </Section>

      <Section id="factors" title="Nine factors" className={TEXT} lede="Durability is built from five factors and opportunity from four. Each gets a rating from 1 to 10.">
        <p className={P}>
          The names below are Ciridae's. The question under each is our plain reading of it, the same wording this app uses in its self-assessment. Ciridae's own definitions and scoring anchors are on{" "}
          <a href={SOURCE.methodology} target="_blank" rel="noopener noreferrer" className={LINK}>
            its methodology page
          </a>
          .
        </p>
        <h3 className="mt-10 mb-4 text-[19px] font-medium tracking-[-0.015em] text-white">Durability</h3>
        <Factors dim="D" />
        <h3 className="mt-10 mb-4 text-[19px] font-medium tracking-[-0.015em] text-white">Opportunity</h3>
        <Factors dim="O" />
        <h3 className="mt-10 mb-4 text-[19px] font-medium tracking-[-0.015em] text-white">The 1 to 10 scale</h3>
        <Rows rows={BANDS.map(([term, detail]) => ({ term, detail }))} />
        <p className={cn(P, "mt-8")}>
          Each score is the average of its ratings, times 10. Every durability factor carries 20% and every opportunity factor 25%, so a company rated 7 on all five durability factors scores 70. Because the ratings are whole numbers, durability moves in steps of 2 and opportunity in steps of 2.5.
        </p>
      </Section>

      <Section id="score" title="The AI score" className={TEXT}>
        <p className={P}>One number sums up the pair: multiply durability by opportunity and take the square root.</p>
        <Formula label="AI score equals the square root of durability times opportunity">AI score = √(durability × opportunity)</Formula>
        <Example companies={companies} stats={stats} subs={subs} />
        <p className={cn(P, "mt-10")}>A plain average would let one strong score cover for a weak one. This formula does not: the further apart the two scores sit, the more the result drops below their average.</p>
        <div className="mt-8">
          <BalanceDemo />
        </div>
      </Section>

      <Section id="quadrants" title="Medians and quadrants" className={TEXT}>
        <p className={P}>
          Ciridae splits the index at the middle value of each score. Today those medians are {medD} for durability and {medO} for opportunity. That makes four groups, and the names are Ciridae's.
        </p>
        <Rows
          className="mt-8"
          rows={QUADRANTS.map((q, i) => ({
            term: q,
            detail: quads[i].rule,
            value: stats ? plural(stats.quad[i], "company", "companies") : undefined,
          }))}
        />
        <p className={cn(P, "mt-8")}>
          Placing a company in a group is this site's calculation, not a label Ciridae publishes per company. We compare the published scores with medians computed from the same data, and a score that sits exactly on a median counts as above it. Ciridae may treat ties differently.
        </p>
      </Section>

      <Section id="percentile" title="Percentile and gap" className={TEXT}>
        <Rows
          rows={[
            {
              term: "Percentile",
              detail: `The share of scored companies with a strictly lower AI score, counted from all ${stats ? int(stats.scored) : "5,947"} published scores and rounded to a whole percent. It is never rounded up to 100 or down to 0.`,
            },
            {
              term: "Margin of safety",
              detail: (
                <>
                  Durability minus opportunity, in points. Positive means more protection than upside, negative the reverse. Ciridae's essay uses it to compare sectors and firms, and it appears as the gap on those pages here.{" "}
                  <a href={href.essay()} className={LINK}>
                    Read the essay summary
                  </a>
                </>
              ),
            },
          ]}
        />
      </Section>

      <Section id="build" title="Build a score" lede="Nine sliders, one per factor. The ring, the two totals and the dot on the map follow them with the same arithmetic the index uses. Cross a median and the quadrant changes.">
        <ScoreInstrument stats={stats} presets={presets} />
        <p className="mt-4 max-w-[760px] text-[13px] leading-relaxed text-muted-foreground">
          The sliders start at ratings that land exactly on today's medians. The named starting points load Ciridae's nine published ratings for that company, so the result matches its published scores. Moving a slider after that is your own what-if, not a rating.
        </p>
      </Section>

      <Section id="self" title="What this app adds: a self-assessment" className={TEXT} lede="Everything above is Ciridae's framework and Ciridae's scores. Three things on this site are not. Each is labelled where it appears.">
        <p className={P}>
          The assessment asks nine questions, one per factor, each with five answers. An answer stands for the middle of one band on the 1 to 10 scale, and the same formulas then apply, so a result can run from {(ANCHORS[0] * 10).toFixed(0)} to {(ANCHORS[4] * 10).toFixed(0)}.
        </p>
        <Rows className="mt-8" rows={ANCHORS.map((a, i) => ({ term: `Answer ${i + 1}`, detail: `Stands for the ${BANDS[i][0]} band`, value: a.toFixed(1) }))} />
        <p className={cn(P, "mt-8")}>
          <span className="font-medium text-white">How faithful it is.</span> The arithmetic is Ciridae's. The inputs are not: one person's answers to our shortened questions stand in for an analyst's research, so the result is a direction, not a rating.
        </p>
      </Section>

      <Section id="public" title="Public companies, estimated from the 10-K" className={TEXT}>
        <p className={P}>
          {pub ? plural(pub.list.length, "listed company", "listed companies") : "Twelve listed companies"} on this site carry scores that Ciridae did not publish. An AI model reads three sections of each company's latest Form 10-K in full (the business description, the risk factors and management's discussion) and rates the nine factors against Ciridae's published rubric. To keep its scale in line, each estimate is anchored on Ciridae's own ratings for comparable private companies{anchored ? `, ${anchored} in all` : ""}, and each company page names the ones used.
        </p>
        <p className={cn(P, "mt-5")}>
          <span className="font-medium text-white">How faithful it is.</span> These are AI estimates. They are labelled as such everywhere, kept out of every index statistic on this site, and shown as a position on the map without a quadrant verdict.{" "}
          <a href={href.publicComps()} className={LINK}>
            See the companies
          </a>
        </p>
      </Section>

      <Section id="profit" title="The profit estimate" className={TEXT}>
        <p className={P}>
          A result page can turn a company's revenue and headcount into a rough first-year EBITDA gain. The idea: AI frees a share of each employee's working time, so with headcount held flat each employee carries more revenue, and the margin on that added revenue is the gain. It is arithmetic on five assumptions, and here every one of them is a placeholder we chose so the sum has something to work on. None is a benchmark, a Ciridae figure or a forecast. The example below uses {money(sample.rev * 1e6)} of revenue, {int(sample.head)} people and a {sample.margin}% EBITDA margin.
        </p>
        <Rows
          className="mt-8"
          rows={[
            { term: "Starting point", detail: `Revenue and headcount start blank. Nothing is assumed about the size of a business, and no figure appears until revenue is entered. For a public company they are filled from its 10-K. EBITDA margin and loaded cost per person start at placeholder values (${sample.margin}% and $${sample.cost}K) until replaced.` },
            { term: "Hours freed", detail: `Share of work AI can touch (${sample.app}%) × improvement on that work (${sample.imp}%) × one half, because half of the gain is counted in year one while the tools are rolled out. On a company page the first two start from that company's ratings for AI Applicability and Improvement Magnitude (Ciridae's for an index company, our 10-K estimate for a public one), so the estimate follows the score; here they are shown at their placeholder values.`, value: `${est.freedPct.toFixed(2)}%` },
            { term: "Revenue per employee", detail: `Revenue ÷ headcount is ${money(est.rpeNow)} today. With that share of each person's time back, the same person carries 1 ÷ (1 − time freed) as much: ${est.growth.toFixed(2)}% more. This is the most the freed time can carry; it assumes all of it is filled with paid work.`, value: money(est.rpe) },
            { term: "Added revenue", detail: "The rise in revenue per employee × headcount.", value: money(est.addRev) },
            { term: "EBITDA gain", detail: `Added revenue × the margin earned on it (${sample.cm}%). That is the whole gain. The freed hours are what carries the extra revenue, so they are not also counted as a cost saving.`, value: money(est.uplift) },
            { term: "Capacity redeployed", detail: `Shown for scale only: labor cost (headcount × $${sample.cost}K loaded cost per person, never more than revenue minus EBITDA) × hours freed. It is not added to the gain.`, value: money(est.capacity) },
            { term: "Value at a multiple", detail: `EBITDA gain × an enterprise value multiple (${sample.mult}×).`, value: money(est.ev) },
            { term: "Cash released", detail: `Revenue ÷ 365 × receivable days removed (${sample.dso}). Shown beside the gain, not added to it.`, value: money(est.cash) },
          ]}
        />
        <p className={cn(P, "mt-8")}>
          <span className="font-medium text-white">How faithful it is.</span> It is an illustration. Change any assumption on a result page and the answer moves with it.
        </p>
      </Section>

      <Section id="limits" title="Limits" className={TEXT}>
        <Rows
          rows={[
            { term: "Scores are opinions", detail: "Index scores are Ciridae's published judgments, not measurements and not investment advice." },
            { term: "Not every company is scored", detail: stats ? `${int(stats.companies - stats.scored)} of ${int(stats.companies)} listed companies have no score. They read "Not scored" and are left out of every median, count and chart.` : "A few listed companies have no score and are left out of every median, count and chart." },
            {
              term: "Snapshots differ",
              detail: stats
                ? `Index data was fetched ${longDate(stats.asOf)}. Public comparables carry market data from ${stats.comps.asOf ? longDate(stats.comps.asOf) : "an earlier date"}. The essay's charts use its own snapshot from March 2026.`
                : "The index, the public comparables and the essay each carry their own date.",
            },
            { term: "Ratings without the reasoning", detail: `This site carries Ciridae's nine ratings for each scored company as numbers${subs ? ` (${int(subs.size)} companies)` : ""}. Ciridae's written reasoning for each rating is not copied here; it is on Ciridae's own company pages.` },
          ]}
        />
        <SourceNote href={SOURCE.methodology} label="Ciridae's methodology page" className="mt-10">
          The framework, the factor names and the quadrant names are Ciridae's. The explanations here are ours. For the full rubric, read
        </SourceNote>
      </Section>
    </>
  )
})

export default function Methodology({ route }: { route: RouteOf<"methodology"> }) {
  const stats = useSiteData("stats")
  const companies = useSiteData("companies")
  const subs = useSiteData("subscores")
  const [query, setQuery] = useQueryState(route)
  const write = useCallback((id: string | null) => setQuery({ s: id }), [setQuery])
  const { active, jump } = useChapters(CHAPTERS, query.s, write, !!stats)
  const nav = { chapters: CHAPTERS, active, onJump: jump, hrefFor: (id: string) => href.methodology(id === CHAPTERS[0].id ? undefined : id), label: "On this page" }
  return (
    <SiteShell current="methodology" title="Methodology" source={SOURCE.methodology}>
      <PageHeader title="How the scores work" lede="Two scores out of 100, durability and opportunity, combined into one AI score. This is our explanation of Ciridae's framework, followed by what this app adds to it." asOf={stats?.asOf ?? null} />
      <ReportLayout nav={nav}>
        <Body stats={stats} companies={companies} subs={subs} />
      </ReportLayout>
    </SiteShell>
  )
}

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ArrowRightIcon, ArrowUpRightIcon, SearchIcon } from "lucide-react"
import { toast } from "sonner"
import { CopyButton } from "@/components/animate-ui/components/buttons/copy"
import { Brand, ConceptFooter } from "@/components/Brand"
import { Money, Num, Span } from "@/components/Num"
import { DistributionChart, QuadrantChart } from "@/components/result/Charts"
import { Estimator } from "@/components/result/Estimator"
import { Evidence, Reported } from "@/components/result/Evidence"
import { IndexFacts, IndexRatings } from "@/components/result/IndexDetail"
import { Hint, LINK, Ledger, ListRow, Meter, ScoreRing, Section, f1 } from "@/components/result/Parts"
import { ScrollProgress, SectionNav, type NavItem } from "@/components/result/SectionNav"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ANCHORS, D_COUNT, QUESTIONS, hasAll, scoreAnswers } from "@/lib/assessment"
import { DEFAULTS, O1_MID, O2_MID, clampInput, percentFromRating, money, type EstimatorInputs, type EstimatorKey } from "@/lib/estimator"
import { QUADRANT_LINE, neighbors, percentileOf, quadrantOf, type Company, type Scored } from "@/lib/index-data"
import { comparables, longDate, readComparables, type PublicCompany } from "@/lib/public-data"
import { absoluteUrl, href, type Answers, type Route } from "@/lib/route"
import { useSiteData } from "@/lib/site-data"
import { useIndex } from "@/lib/use-index"
import { cn } from "@/lib/utils"

type ResultRoute = Extract<Route, { screen: "result" }>
type Props = {
  route: ResultRoute
  navigate: (r: Route, opts?: { replace?: boolean }) => void
  openSearch: () => void
}
// published: Ciridae's index score. self: nine answers. public: estimated from a 10-K.
// like: comparables only, no score. combined: the visitor's answers plus comparables.
type Mode = "published" | "self" | "public" | "like" | "combined"

const CONTACT = "https://ciridae.com/contact"
const round1 = (x: number) => Math.round(x * 10) / 10
const times = (x: number) => (x >= 10 ? `${Math.round(x).toLocaleString("en-US")} times` : `${x.toFixed(1)} times`)
const blank = (): Answers => QUESTIONS.map(() => null)
// a label dropped into a sentence: lower the first letter, unless the first word is an acronym such as AI
const midSentence = (s: string) => (/^[A-Z]{2,}\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1))

function Loading() {
  return (
    <div className="py-16" aria-label="Loading the index" data-testid="result-loading">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-6 h-12 w-80 max-w-full" />
      <Skeleton className="mt-4 h-5 w-64 max-w-full" />
      <div className="mt-12 grid gap-8 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    </div>
  )
}

export default function Result({ route, navigate, openSearch }: Props) {
  const ix = useIndex()
  const { slug, ticker, vertical, answers } = route
  const [scrolled, setScrolled] = useState(false) // header backdrop only once the page has moved
  const [pastScore, setPastScore] = useState(false) // phone action bar only once the score is behind the reader
  const [section, setSection] = useState("score")
  useEffect(() => {
    const onScroll = () => {
      setScrolled(scrollY > 6)
      const score = document.getElementById("score")
      setPastScore(!!score && score.getBoundingClientRect().bottom < 80)
    }
    onScroll()
    addEventListener("scroll", onScroll, { passive: true })
    return () => removeEventListener("scroll", onScroll)
  }, [])

  // Estimator inputs are edited locally and written to the URL a beat later, so dragging a slider
  // does not flood the history API. A change that arrives from the URL (Back, Forward, pasted link) wins.
  const [est, setEst] = useState<Partial<EstimatorInputs>>(route.est)
  const written = useRef(JSON.stringify(route.est))
  useEffect(() => {
    const incoming = JSON.stringify(route.est)
    if (incoming !== written.current) {
      written.current = incoming
      setEst(route.est)
    }
  }, [route.est])
  // The comparables view is built on revenue and headcount. While one of them is being retyped (empty for a
  // moment) the page keeps the last complete pair, and the half-typed state is not written to the URL.
  const size = useRef({ rev: route.est.rev ?? 0, head: route.est.head ?? 0 })
  const complete = !vertical || ((est.rev ?? 0) > 0 && (est.head ?? 0) > 0)
  if (vertical && complete) size.current = { rev: est.rev as number, head: est.head as number }
  useEffect(() => {
    const next = JSON.stringify(est)
    if (next === written.current || !complete) return
    const t = setTimeout(() => {
      written.current = next
      navigate({ screen: "result", slug, ticker, vertical, answers, est }, { replace: true })
    }, 250)
    return () => clearTimeout(t)
  }, [est, complete, slug, ticker, vertical, answers, navigate])

  const company = slug && ix ? ix.bySlug.get(slug) : undefined
  const pub = ticker && ix ? ix.pub.byTicker.get(ticker) : undefined
  const ownAll = !!answers && hasAll(answers)
  const mode: Mode = ticker ? "public" : vertical ? (answers ? "combined" : "like") : answers ? "self" : "published"

  // comparables follow the revenue and headcount in the estimator, so editing them re-ranks the list
  const comps = useMemo(() => (ix && vertical ? comparables(ix.pub, vertical, size.current.rev * 1e6, size.current.head) : []), [ix, vertical, size.current.rev, size.current.head])
  const read = useMemo(() => readComparables(comps), [comps])

  const values = useMemo(() => {
    if (mode === "public") return pub ? { d: pub.durability, o: pub.opportunity, score: pub.score } : null
    if (mode === "combined" && answers) {
      if (ownAll) return scoreAnswers(answers)
      if (!read.opportunity) return null
      // durability from the visitor's five answers, opportunity borrowed from the comparables' median
      const d = (answers.slice(0, D_COUNT).reduce<number>((s, a) => s + ANCHORS[a as number], 0) / D_COUNT) * 10
      const o = read.opportunity.median
      return { d, o, score: Math.sqrt(d * o) }
    }
    if (mode === "self" && answers) return scoreAnswers(answers)
    if (company && company.score !== null && company.d !== null && company.o !== null) return { d: company.d, o: company.o, score: company.score }
    return null
  }, [mode, pub, answers, ownAll, read.opportunity, company])

  // O1 (AI Applicability) and O2 (Improvement Magnitude) for the company on screen: Ciridae's own ratings for an
  // index company, this app's 10-K estimates for a public one. They set where the first two assumptions start.
  const subs = useSiteData("subscores", mode === "published" && !!slug)
  const rated = useMemo(() => {
    if (mode === "public" && pub) return { o1: pub.subscores.O1.score, o2: pub.subscores.O2.score, by: "our 10-K estimate" }
    const own = mode === "published" && slug ? subs?.get(slug) : null
    return own ? { o1: own.O1, o2: own.O2, by: "Ciridae's rating" } : null
  }, [mode, pub, slug, subs])

  const defaults = useMemo<EstimatorInputs>(() => {
    const d = { ...DEFAULTS }
    if (ownAll && answers) Object.assign(d, { app: O1_MID[answers[5] as number], imp: O2_MID[answers[6] as number] })
    // ratings on the two factors the estimate leans on: how much of the work AI can touch, and by how much
    if (rated && !ownAll) Object.assign(d, { app: percentFromRating(rated.o1, O1_MID), imp: percentFromRating(rated.o2, O2_MID) })
    if (pub) {
      const f = pub.financials
      const m = f.ebitda_margin_approx ?? f.operating_margin
      if (f.revenue !== null) d.rev = round1(f.revenue / 1e6)
      if (f.employees !== null) d.head = f.employees
      if (m !== null) d.margin = round1(m * 100)
    }
    if (vertical && read.margin) d.margin = round1(read.margin.median * 100)
    return d
  }, [answers, ownAll, pub, vertical, read.margin, rated])
  const inputs = useMemo(() => ({ ...defaults, ...est }), [defaults, est])
  // The link carries only what the visitor changed: a value put back to its starting point drops out again.
  // On the comparables view revenue and headcount are the visitor's own entries, so those two always stay.
  const setInput = (key: EstimatorKey, raw: number) =>
    setEst((prev) => {
      const v = clampInput(key, raw)
      const next = { ...prev, [key]: v }
      if (v === defaults[key] && !(vertical && (key === "rev" || key === "head"))) delete next[key]
      return next
    })

  const shell = (body: ReactNode, nav: NavItem[] = [], bar?: ReactNode) => (
    <div className={cn("mx-auto w-full max-w-[1040px] px-4 sm:px-8", bar && "max-md:pb-20")}>
      <header data-testid="result-header" data-scrolled={scrolled} className="group/header sticky top-0 z-40 -mx-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3 sm:-mx-8 sm:px-8">
        {/* solid backdrop with a hairline edge: fades in only after scrolling starts. No blur: on a black page it shows nothing and costs a full repaint of the strip on every scrolled frame */}
        <div aria-hidden="true" data-testid="header-backdrop" className="pointer-events-none absolute inset-0 -z-10 border-b border-[var(--hairline)] bg-black opacity-0 transition-opacity duration-200 group-data-[scrolled=true]/header:opacity-100" />
        {nav.length > 1 && <ScrollProgress />}
        <Brand onClick={() => navigate({ screen: "home" })} />
        {nav.length > 1 && (
          <div className="order-last flex w-full justify-start md:order-none md:w-auto">
            <SectionNav items={nav} onActive={setSection} />
          </div>
        )}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* the way into the index site; Back returns here */}
          <a href={href.index()} data-testid="result-index" className="press rounded-full px-2.5 py-1.5 text-[13px] text-muted-foreground outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring">
            <span className="lg:hidden">Index</span>
            <span className="hidden lg:inline">Browse the index</span>
          </a>
          <Button variant="outline" onClick={() => openSearch()} data-testid="result-search" className="h-9 gap-2 rounded-full border-[var(--line)] px-3.5 text-[13px] font-normal text-muted-foreground hover:text-white">
            <SearchIcon className="size-3.5" />
            Look up a company
            <kbd className="ml-1 hidden rounded border border-[var(--line)] px-1.5 font-sans text-[11px] leading-[18px] text-muted-foreground md:inline">/</kbd>
          </Button>
        </div>
      </header>
      {body}
      <footer className="border-t border-[var(--hairline)] py-8">
        <ConceptFooter />
      </footer>
      {bar}
    </div>
  )

  if (!ix) return shell(<Loading />)

  const verticalInfo = vertical ? ix.pub.verticals.find((v) => v.key === vertical) : undefined
  const missing = mode === "like" || mode === "combined" ? comps.length === 0 || (mode === "combined" && !values) : !values
  if (missing) {
    const listed = mode === "published" && company
    return shell(
      <main className="py-20 sm:py-28" data-testid="result-missing">
        <h1 className="max-w-[20ch] text-[34px] leading-[1.05] font-medium tracking-[-0.03em] sm:text-[48px]">
          {listed ? `${company.name} is listed, but not scored yet.` : mode === "public" ? "That public company has not been scored." : vertical ? "No public comparables for that yet." : "That company is not in the index."}
        </h1>
        <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-muted-foreground">
          {listed
            ? "Ciridae has not published durability and opportunity scores for it. Nine questions on the same framework will give you a directional score."
            : "The link may be out of date, or the name may be listed differently. Nine questions will give you a directional score either way."}
        </p>
        <Button size="lg" className="mt-8 h-11 rounded-full px-5 text-[15px]" onClick={() => navigate({ screen: "assess", q: 1, answers: blank(), slug: company?.slug, est: {} })}>
          Answer nine questions
          <ArrowRightIcon />
        </Button>
      </main>,
    )
  }

  const scored = values // null only on the comparables-only view
  // comparable: on the same footing as the index (Ciridae's own scores, or nine self-assessed answers)
  const comparable = mode === "published" || mode === "self" || (mode === "combined" && ownAll)
  const quadrant = scored && comparable ? quadrantOf(scored.d, scored.o, ix) : null
  const pct = scored && comparable ? percentileOf(scored.score, ix) : null
  const published = company && company.score !== null && company.d !== null && company.o !== null ? (company as Scored) : null
  const name = pub?.display ?? company?.name ?? "Your company"
  const sizing = vertical ? size.current : { rev: inputs.rev, head: inputs.head }
  const rpe = sizing.head > 0 ? (sizing.rev * 1e6) / sizing.head : 0
  const sizeLine = `${money(sizing.rev * 1e6)} revenue, ${sizing.head.toLocaleString("en-US")} people, ${money(rpe)} per employee`
  const peers = scored && (mode === "published" || mode === "self") ? neighbors(ix, scored, mode === "self" ? undefined : (company ?? undefined)) : null
  const publicPeers = pub ? ix.pub.list.filter((c) => c.verticalKey === pub.verticalKey && c.ticker !== pub.ticker).sort((a, b) => Math.abs(a.score - pub.score) - Math.abs(b.score - pub.score)).slice(0, 5) : []
  const shareRoute: ResultRoute = { screen: "result", slug, ticker, vertical, answers, est: vertical ? { ...est, ...size.current } : est }
  const shareUrl = absoluteUrl(shareRoute)
  const open = (c: Company) => navigate({ screen: "result", slug: c.slug, est: {} })
  const openPublic = (c: PublicCompany) => navigate({ screen: "result", ticker: c.ticker, est: {} })
  const sub = (dim: "D" | "O") => QUESTIONS.map((q, i) => ({ q, v: answers && answers[i] !== null ? ANCHORS[answers[i] as number] : null })).filter((x) => x.q.dim === dim && x.v !== null) as { q: (typeof QUESTIONS)[number]; v: number }[]
  const weakest = answers ? [...sub("D")].sort((a, b) => a.v - b.v)[0] : null
  const strongest = ownAll ? [...sub("O")].sort((a, b) => b.v - a.v)[0] : null
  // How the list was put together, so the copy never claims "closest" for what is simply every company we have.
  const sizes = comps.map((c) => c.sizeMultiple)
  const smallest = sizes.length ? Math.min(...sizes) : 0
  const largest = sizes.length ? Math.max(...sizes) : 0
  const nearSize = sizes.filter((x) => x >= 0.5 && x <= 2).length // within half to double the visitor's revenue
  const kind = (verticalInfo?.label ?? "").toLowerCase()
  const inVertical = verticalInfo?.count ?? 0
  const compsFrom: "all" | "some" | "mixed" = comps.some((c) => !c.sameVertical) ? "mixed" : comps.length >= inVertical ? "all" : "some"
  const compsTitle = compsFrom === "all" ? `The ${comps.length} public ${kind} companies we scored` : compsFrom === "some" ? `The ${comps.length} closest of ${inVertical} public ${kind} companies` : `The ${comps.length} closest public companies`
  const compsLead =
    compsFrom === "all"
      ? "Every public company we have scored in your vertical, ordered by how close its revenue per employee is to yours. That says more about the kind of work than size does."
      : compsFrom === "some"
        ? "Picked inside your vertical by revenue per employee, which says more about the kind of work than size does."
        : "Your vertical first, then the nearest from other verticals by revenue per employee, which says more about the kind of work than size does."
  const sizeNote =
    smallest >= 2
      ? `Public companies are much larger than most private ones: even the smallest of these has ${times(smallest)} your revenue. Read them as the same kind of work at a different scale.`
      : largest <= 0.5
        ? `You are larger than every one of these: even the biggest has ${largest >= 0.1 ? `${Math.round(largest * 100)}%` : "under a tenth"} of your revenue. Read them as the same kind of work at a different scale.`
        : nearSize > 0
          ? `${nearSize === 1 ? "One of these is" : `${nearSize} of these are`} within half to double your revenue, which is unusual for a public comparable.`
          : "None of these is close to your size: some are well under half your revenue, the rest more than double it."

  const badge = { published: "Published by Ciridae", self: "Self-assessed, directional", public: "Public, estimated from 10-K", like: "Not a score yet", combined: "Estimate: your answers plus comparables" }[mode]
  const subtitle =
    mode === "public" && pub
      ? `${pub.ticker}, ${pub.vertical}. ${pub.filing.form} for the fiscal year ended ${longDate(pub.financials.fiscal_year_end)}`
      : mode === "like" || mode === "combined"
        ? `${verticalInfo?.label ?? "Private company"}. ${sizeLine}`
        : company
          ? `Portfolio company of ${company.firm}`
          : null
  const method =
    mode === "public"
      ? "AI-estimated from the company's latest 10-K and calibrated against Ciridae's published ratings for comparable private companies. It is not one of Ciridae's own scores, so no quadrant label is given."
      : mode === "combined"
        ? ownAll
          ? "Built from your nine answers on Ciridae's published framework. Index scores are set by Ciridae analysts, so read every comparison here as directional."
          : "Durability comes from your five answers. Opportunity is the median of the public companies like yours, AI-estimated from their 10-Ks and calibrated against Ciridae's ratings for comparable private companies. Those are not Ciridae's own scores, so no quadrant label is given."
        : mode === "self"
          ? "Built from your nine answers on Ciridae's published framework. Index scores are set by Ciridae analysts, so read every comparison here as directional."
          : "Ciridae's published score, as listed on ai-transformation.fyi. AI score is the square root of durability times opportunity, so a company has to be strong on both."

  const comparableList = (
    <div data-testid="comparables">
      <ul>
        {comps.map((c) => (
          <ListRow
            key={c.company.ticker}
            testId="comparable-row"
            title={c.company.display}
            sub={
              <>
                <span className={c.closeness === "Close match" ? "text-[#c9d8ff]" : undefined}>{c.closeness}</span>. {c.company.ticker}
                {c.sameVertical ? "" : `, ${c.company.vertical}`}. Revenue per employee {money(c.company.financials.revenue_per_employee as number)},{" "}
                {Math.abs(c.rpeDiffPct) < 1 ? "level with" : `${Math.abs(c.rpeDiffPct).toFixed(0)}% ${c.rpeDiffPct > 0 ? "above" : "below"}`} yours. {c.sizeMultiple >= 1 ? `${times(c.sizeMultiple)} your revenue` : `${times(1 / c.sizeMultiple)} smaller than you`}.
              </>
            }
            value={
              <span className="hidden sm:block">
                {f1(c.company.opportunity)}
                <span className="block text-[12px] font-normal text-muted-foreground">opportunity</span>
              </span>
            }
            onOpen={() => openPublic(c.company)}
          />
        ))}
      </ul>
      <p className="mt-5 max-w-[70ch] px-3 text-[13px] leading-relaxed text-muted-foreground" data-testid="scale-note">
        {sizeNote} Ranked by how close their revenue per employee is to yours, then by size. Scores are AI estimates from each 10-K, calibrated against Ciridae's ratings for comparable private companies. They are not Ciridae's own scores.
      </p>
    </div>
  )

  const nav: NavItem[] = [
    { id: "score", label: mode === "like" ? "First read" : "Score" },
    ...(mode === "like" || mode === "combined" ? [{ id: "comparables", label: "Comparables" }] : []),
    ...(mode === "public" ? [{ id: "evidence", label: "Evidence" }] : []),
    ...(mode === "published" && scored && slug ? [{ id: "ratings", label: "Ratings" }] : []),
    ...(scored ? [{ id: "context", label: "In context" }] : []),
    { id: "worth", label: "Worth" },
    { id: "handoff", label: "Share" },
  ]

  // Phone only: one next action for where the reader is. Hidden at the top and once the share section is on screen.
  const copyLink = () =>
    navigator.clipboard.writeText(shareUrl).then(
      () => toast.success("Link copied", { id: "copied", description: "Anyone who opens it sees this result." }),
      () => toast.error("Could not copy automatically", { id: "copied", description: "Select the link and copy it by hand." }),
    )
  const barShown = pastScore && section !== "handoff"
  const bar = (
    <div data-testid="phone-bar" data-open={barShown} aria-hidden={!barShown} className="fixed inset-x-0 bottom-0 z-40 translate-y-full border-t border-[var(--hairline)] bg-black/80 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-xl transition-transform duration-200 ease-out data-[open=true]:translate-y-0 md:hidden">
      {section === "worth" ? (
        <Button tabIndex={barShown ? 0 : -1} onClick={copyLink} data-testid="phone-bar-action" className="h-11 w-full rounded-full text-[15px]">
          Copy link to this result
        </Button>
      ) : (
        <Button tabIndex={barShown ? 0 : -1} onClick={() => document.getElementById("worth")?.scrollIntoView({ behavior: "smooth", block: "start" })} data-testid="phone-bar-action" className="h-11 w-full rounded-full text-[15px]">
          See what it could be worth
          <ArrowRightIcon />
        </Button>
      )}
    </div>
  )

  return shell(
    <main data-testid="result" data-mode={mode} data-score={scored ? f1(scored.score) : ""} data-d={scored ? f1(scored.d) : ""} data-o={scored ? f1(scored.o) : ""} data-quadrant={quadrant ?? ""} data-pct={pct ?? ""}>
      {/* 1. The headline */}
      <section id="score" className={cn("grid items-center gap-10 py-12 sm:py-20", scored && "md:grid-cols-[1fr_auto]")} aria-labelledby="score-title">
        <div className="min-w-0">
          <h1 id="score-title" className="text-[40px] leading-[1.02] font-medium tracking-[-0.04em] text-balance sm:text-[60px]" data-testid="result-name">
            {mode === "like" ? `${verticalInfo?.label ?? "Public"} companies like yours` : name}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground" data-testid="result-subtitle">
            <span className="text-white" data-testid="result-badge">
              {badge}
            </span>
            {subtitle ? `. ${subtitle}` : ""}
            {(mode === "like" || mode === "combined") && (
              <>
                .{" "}
                <button type="button" data-testid="like-edit" onClick={() => navigate({ screen: "like", vertical, est: sizing })} className={LINK}>
                  Change these
                </button>
              </>
            )}
          </p>
          {mode === "published" && slug && <IndexFacts slug={slug} />}
          {quadrant && (
            <>
              {/* the four groups are this page's split of the index at its medians, so the label says whose it is */}
              <p className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
                <span className="text-[22px] leading-none font-medium tracking-[-0.02em]" data-testid="result-quadrant">
                  {quadrant}
                </span>
                <span className="text-[13px] text-muted-foreground" data-testid="result-quadrant-source">
                  Our grouping, not a Ciridae label
                </span>
              </p>
              <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-[#c9cfda]">{QUADRANT_LINE[quadrant]}</p>
            </>
          )}
          {mode === "public" && pub && <p className="mt-8 max-w-[58ch] text-[17px] leading-relaxed text-[#dfe4ee]">{pub.summary}</p>}
          {mode === "like" ? (
            <p className="mt-8 max-w-[60ch] text-[17px] leading-relaxed text-[#dfe4ee]">
              {compsFrom === "all" ? `These are the public ${kind} companies we have scored from their SEC filings.` : "These are the public companies closest to you, scored from their SEC filings."} This is a first read of companies like yours. It becomes about you once you answer five questions.
            </p>
          ) : (
            <p className="mt-6 max-w-[60ch] text-[13px] leading-relaxed text-muted-foreground" data-testid="result-method">
              {method}
            </p>
          )}
        </div>
        {scored && (
          <div className="order-first justify-self-start md:order-none md:justify-self-end">
            <ScoreRing score={scored.score} />
          </div>
        )}
      </section>

      {/* 2. The two halves against the index, with the one sentence that qualifies them */}
      {scored ? (
        <section aria-label="Score components" className="grid gap-x-16 gap-y-10 border-t border-white/[0.08] py-10 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
          <div className="space-y-8">
            <Meter label="Durability" hint="Will the company's market position and profit pool survive what AI does to its industry?" value={scored.d} median={ix.medD} testId="result-d" source={mode === "combined" ? "From your five durability answers" : undefined} />
            <Meter
              label="Opportunity"
              hint="How much unrealized AI upside is still inside the business?"
              value={scored.o}
              median={ix.medO}
              testId="result-o"
              source={mode === "combined" ? (ownAll ? "From your four opportunity answers" : `Median of ${read.opportunity?.n ?? 0} public comparables`) : undefined}
            />
          </div>
          <div className="text-[17px] leading-relaxed text-[#c9cfda]">
            {pct !== null ? (
              <p>
                Scores higher than{" "}
                <Num value={pct} digits={0} suffix="%" testId="result-pct" className="font-medium text-white" />{" "}
                of the {ix.n.toLocaleString("en-US")} companies in Ciridae's index.
              </p>
            ) : mode === "public" && pub ? (
              <p data-testid="confidence">
                <span className="font-medium text-white">Confidence in this estimate: {pub.confidence}.</span> {pub.confidence_reason}
              </p>
            ) : (
              <p data-testid="provenance">
                <span className="font-medium text-white">Half yours, half borrowed.</span> Five answers from you, and {read.opportunity?.n ?? 0} public filings standing in for the opportunity half. AI score is the square root of durability times opportunity.
              </p>
            )}
            <p className="mt-5 text-[15px] text-muted-foreground">
              {mode === "public" && pub ? (
                <>
                  Filed {longDate(pub.filing.filed)}.{" "}
                  <a href={pub.filing.url} target="_blank" rel="noopener noreferrer" className={`${LINK} inline-flex items-center gap-1`}>
                    Read the {pub.filing.form} on sec.gov
                    <ArrowUpRightIcon className="size-3.5" />
                  </a>
                </>
              ) : mode === "combined" && !ownAll ? (
                <>
                  Want the opportunity half to be yours too?{" "}
                  <button type="button" data-testid="result-own-opp" onClick={() => navigate({ screen: "assess", q: D_COUNT + 1, answers: answers!, vertical, est: sizing })} className={LINK}>
                    Answer four more questions
                  </button>
                </>
              ) : mode === "self" && published ? (
                <>
                  Ciridae's published score for {published.name} is <span className="text-white tabular-nums">{f1(published.score)}</span>.{" "}
                  <button type="button" onClick={() => open(published)} className={LINK}>
                    See the published result
                  </button>
                </>
              ) : mode === "self" || mode === "combined" ? (
                <>
                  Want to change an answer?{" "}
                  <button type="button" onClick={() => navigate({ screen: "assess", q: 1, answers: answers!, slug, vertical, est: vertical ? sizing : {} })} data-testid="result-review" className={LINK}>
                    Review your answers
                  </button>
                </>
              ) : (
                <>
                  Does this not match the business you run?{" "}
                  <button type="button" onClick={() => navigate({ screen: "assess", q: 1, answers: blank(), slug, est: {} })} data-testid="result-disagree" className={LINK}>
                    Score it yourself in nine questions
                  </button>
                </>
              )}
            </p>
          </div>
        </section>
      ) : (
        <section aria-label="First read from the comparables" className="grid gap-x-12 border-t border-white/[0.08] py-6 md:grid-cols-2" data-testid="first-read">
          <Ledger
            flush
            rows={[
              { label: "Opportunity across companies like yours", value: <Span range={read.opportunity} kind="score" testId="read-opp" />, note: read.opportunity ? `Median ${f1(read.opportunity.median)} of 100, estimated from their 10-Ks` : undefined },
              { label: "Revenue per employee", value: <Span range={read.rpe} kind="money" testId="read-rpe" />, note: <span data-testid="read-rpe-yours" data-value={`Yours: ${money(rpe)}`}>Yours: <Money value={rpe} /></span> },
            ]}
          />
          <Ledger
            flush
            className="max-md:border-t max-md:border-white/[0.08]"
            rows={[
              { label: "Operating margin", value: <Span range={read.operatingMargin} kind="percent" testId="read-opm" />, note: "As reported" },
              { label: "Receivable days", value: <Span range={read.receivableDays} kind="days" testId="read-dso" />, note: read.receivableDays ? `As reported by ${read.receivableDays.n} of ${comps.length}` : undefined },
            ]}
          />
        </section>
      )}

      {/* 3a. Comparables, for a private company */}
      {(mode === "like" || mode === "combined") && (
        <Section id="comparables" title={compsTitle} lead={compsLead}>
          {comparableList}
          {mode === "like" && (
            <div className="mt-12 rounded-2xl border border-white/[0.09] bg-card p-5 sm:p-8" data-testid="refine">
              <p className="text-[19px] font-medium tracking-[-0.01em]">Make it about you in five questions</p>
              <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
                These companies do similar work, so their opportunity scores can stand in for yours as a rough first guess. Durability is specific to a company: your customers, your contracts, your licenses. Answer the five durability questions and you get an estimate that is yours on one half and theirs on the other, clearly marked.
              </p>
              <Button size="lg" data-testid="refine-start" className="mt-6 h-11 rounded-full px-5 text-[15px]" onClick={() => navigate({ screen: "assess", q: 1, answers: blank(), vertical, est: sizing })}>
                Answer five questions
                <ArrowRightIcon />
              </Button>
            </div>
          )}
        </Section>
      )}

      {/* 3b. Evidence, for a public company */}
      {mode === "public" && pub && (
        <Section id="evidence" title="Nine ratings, each with the line it rests on">
          <Evidence company={pub} method={ix.pub.method} />
        </Section>
      )}

      {/* 3c. Ciridae's nine ratings, for an index company */}
      {mode === "published" && scored && slug && (
        <Section id="ratings" title="The nine ratings behind the two scores" lead="Ciridae rates every company on five durability factors and four opportunity factors. Each bar is marked with the median for the company's sector, so a rating reads as strong or weak for its kind of business.">
          <IndexRatings slug={slug} name={name} />
        </Section>
      )}

      {/* 4. In context */}
      {scored && (
        <Section
          id="context"
         
          title={comparable ? `Where ${company ? name : "you"} ${company ? "sits" : "sit"} among ${ix.n.toLocaleString("en-US")} companies` : `Where ${mode === "public" ? name : "this estimate"} would sit on Ciridae's map`}
          lead={
            comparable
              ? "This page sorts Ciridae's index into four groups, split at its median durability and median opportunity. The split and the group names are ours, not Ciridae's."
              : "The dots are Ciridae's published index. This position is an AI estimate and not one of Ciridae's own scores, so treat it as a placement and not a quadrant verdict."
          }
        >
          {comparable && quadrant && pct !== null ? (
            <Tabs defaultValue="map" className="gap-8">
              <TabsList className="h-10! rounded-full bg-white/[0.05] p-1">
                <TabsTrigger value="map" className="rounded-full px-4 data-active:bg-white! data-active:text-black!">
                  Quadrant map
                </TabsTrigger>
                <TabsTrigger value="dist" className="rounded-full px-4 data-active:bg-white! data-active:text-black!" data-testid="tab-dist">
                  Score distribution
                </TabsTrigger>
              </TabsList>
              <TabsContent value="map" tabIndex={-1}>
                <QuadrantChart ix={ix} point={{ ...scored, label: name, quadrant }} />
              </TabsContent>
              <TabsContent value="dist" tabIndex={-1}>
                <DistributionChart ix={ix} point={{ ...scored, label: name, quadrant }} pct={pct} />
              </TabsContent>
            </Tabs>
          ) : (
            <QuadrantChart ix={ix} point={{ ...scored, label: mode === "public" ? `${name} (10-K estimate)` : "Your estimate", quadrant: null }} />
          )}

          {answers && (
            <Accordion className="mt-12 border-t border-white/[0.08]">
              <AccordionItem value="answers" className="border-b border-white/[0.08]">
                <AccordionTrigger className="py-4 text-[15px] hover:no-underline" data-testid="answers-trigger">
                  How your {ownAll ? "nine" : "five"} answers scored
                </AccordionTrigger>
                <AccordionContent className="pb-6">
                  <div className="grid gap-10 pt-2 sm:grid-cols-2">
                    {(["D", "O"] as const).map((dim) => (
                      <div key={dim}>
                        <p className="text-[13px] text-muted-foreground">{dim === "D" ? `Durability, ${f1(scored.d)}` : `Opportunity, ${f1(scored.o)}`}</p>
                        {dim === "O" && !ownAll ? (
                          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Not from your answers. It is the median opportunity of the {read.opportunity?.n ?? 0} public companies above.</p>
                        ) : (
                          <ul className="mt-4 space-y-4">
                            {sub(dim).map(({ q, v }) => (
                              <li key={q.code} data-testid="sub-score" data-code={q.code} data-value={v}>
                                <div className="flex items-baseline justify-between gap-4">
                                  <span className="flex items-center gap-1.5 text-sm text-white">
                                    {q.short}
                                    <Hint label="Index name for this factor">Scored in the index as {q.indexName}.</Hint>
                                  </span>
                                  <span className="text-sm text-muted-foreground tabular-nums">{f1(v)} of 10</span>
                                </div>
                                <Progress value={v * 10} aria-label={`${q.short}: ${f1(v)} of 10`} className="mt-2 [&_[data-slot=progress-indicator]]:bg-white/70 [&_[data-slot=progress-track]]:h-[3px] [&_[data-slot=progress-track]]:bg-white/10" />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                  {weakest && (
                    <p className="mt-8 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
                      Thinnest wall: <span className="text-white">{midSentence(weakest.q.short)}</span> ({f1(weakest.v)} of 10).
                      {strongest && (
                        <>
                          {" "}
                          Largest upside: <span className="text-white">{midSentence(strongest.q.short)}</span> ({f1(strongest.v)} of 10).
                        </>
                      )}{" "}
                      Each answer takes the midpoint of the index's own rating band.
                    </p>
                  )}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}

          {peers && (
            <div className="mt-12 grid gap-10 md:grid-cols-2">
              {peers.sameFirm.length > 0 && company && (
                <div data-testid="peers-firm">
                  <p className="px-3 text-[13px] text-muted-foreground">Also in the {company.firm} portfolio</p>
                  <ul className="mt-2">
                    {peers.sameFirm.map((c) => (
                      <ListRow key={c.slug} testId="peer-row" title={c.name} sub={`${c.firm}, ${quadrantOf(c.d, c.o, ix)}`} value={f1(c.score)} onOpen={() => open(c)} />
                    ))}
                  </ul>
                </div>
              )}
              <div data-testid="peers-near">
                <p className="px-3 text-[13px] text-muted-foreground">Closest scores in the index</p>
                <ul className="mt-2">
                  {peers.nearby.map((c) => (
                    <ListRow key={c.slug} testId="peer-row" title={c.name} sub={`${c.firm}, ${quadrantOf(c.d, c.o, ix)}`} value={f1(c.score)} onOpen={() => open(c)} />
                  ))}
                </ul>
              </div>
            </div>
          )}
          {mode === "public" && pub && publicPeers.length > 0 && (
            <div className="mt-12 max-w-[560px]" data-testid="peers-public">
              <p className="px-3 text-[13px] text-muted-foreground">Other public {pub.vertical.toLowerCase()} companies, estimated the same way</p>
              <ul className="mt-2">
                {publicPeers.map((c) => (
                  <ListRow key={c.ticker} testId="peer-row" title={c.display} sub={`${c.ticker}. Durability ${f1(c.durability)}, opportunity ${f1(c.opportunity)}`} value={f1(c.score)} onOpen={() => openPublic(c)} />
                ))}
              </ul>
            </div>
          )}
        </Section>
      )}

      {/* 5. What it is worth */}
      <Section
        id="worth"
       
        title={mode === "public" ? `What AI could add to ${name}’s profit` : "What AI could add to your profit"}
        lead={
          mode === "public"
            ? "A rough first-year EBITDA gain from an AI transformation, worked out from the figures the company reported. The assumptions behind it are placeholders you can edit, so treat it as an illustration, not a forecast or a Ciridae benchmark."
            : "Enter your revenue, headcount and margin to see a rough first-year EBITDA gain from an AI transformation. The assumptions behind it are placeholders you can edit, so treat it as an illustration, not a forecast or a Ciridae benchmark."
        }
      >
        {mode === "public" && pub && <Reported company={pub} />}
        <Estimator
          inputs={inputs}
          overrides={est}
          setInput={setInput}
          fromAnswers={ownAll}
          prefillHint={rated && !ownAll ? `From ${rated.by}` : undefined}
          title={mode === "public" ? "Starting from the filing" : "Your business"}
          lead={mode === "public" ? "Revenue, headcount and margin come from the 10-K. Change anything." : mode === "like" || mode === "combined" ? `Your revenue and headcount. Margin starts at the median of the comparables${read.margin ? `, ${read.marginIsEbitda ? "an approximate EBITDA margin" : "an operating or approximate EBITDA margin"} from their 10-Ks` : ""}.` : "Enter your revenue and headcount."}
          notes={
            mode === "public" && pub
              ? {
                  rev: est.rev === undefined ? "As reported in the 10-K" : "Your figure",
                  head: est.head === undefined ? "As reported in the 10-K" : "Your figure",
                  margin:
                    est.margin !== undefined
                      ? "Your figure"
                      : pub.financials.ebitda_margin_approx !== null
                        ? "Approximate: operating income plus the D&A the company tagged, which can understate it."
                        : "Operating margin as reported. No D&A was tagged, so this is not EBITDA.",
                  cost: est.cost === undefined ? "Placeholder, not in the filing" : "Your figure",
                }
              : mode === "like" || mode === "combined"
                ? {
                    margin:
                      est.margin !== undefined
                        ? "Your figure"
                        : read.margin
                          ? `Median of ${read.margin.n} comparables`
                          : undefined,
                    cost: est.cost === undefined ? "Placeholder" : "Your figure",
                  }
                : {
                    margin: est.margin === undefined ? "Placeholder" : "Your figure",
                    cost: est.cost === undefined ? "Placeholder" : "Your figure",
                  }
          }
        />
      </Section>

      {/* 6. Handoff */}
      <Section id="handoff" title="Take this result to Ciridae" lead="This link is how your result travels: it holds the score and the numbers you entered, and nothing is stored anywhere else.">
        <div className="max-w-[720px]">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input readOnly value={shareUrl} aria-label="Link to this result" data-testid="share-url" onFocus={(e) => e.currentTarget.select()} className="h-11 flex-1 rounded-full border-white/15 bg-white/[0.03] px-4 text-[13px] text-[#c9cfda] md:text-[13px]" />
            <CopyButton
              content={shareUrl}
              variant="outline"
              label="Copy link"
              data-testid="copy-link"
              onCopiedChange={(copied) => copied && toast.success("Link copied", { id: "copied", description: "Anyone who opens it sees this result." })}
              onCopyError={() => toast.error("Could not copy automatically", { id: "copied", description: "Select the link and copy it by hand." })}
              className="h-11 w-auto shrink-0 gap-2 rounded-full border-white/15 px-5 text-sm font-medium"
            />
          </div>
          <Separator className="my-8 bg-white/[0.08]" />
          <a href={CONTACT} target="_blank" rel="noopener noreferrer" data-testid="talk" className={cn(buttonVariants({ size: "lg" }), "h-12 rounded-full px-6 text-[15px]")}>
            Talk to Ciridae
            <ArrowUpRightIcon />
          </a>
          <p className="mt-4 max-w-[56ch] text-[13px] leading-relaxed text-muted-foreground">
            Opens ciridae.com/contact in a new tab. Nothing is sent from this page, so paste the link into your message and they will see exactly what you see.
          </p>
          {mode === "published" && published && (
            <p className="mt-6 text-[13px] text-muted-foreground">
              <a href={`https://ai-transformation.fyi/companies/${published.slug}`} target="_blank" rel="noopener noreferrer" className={`${LINK} inline-flex items-center gap-1`}>
                Read Ciridae's full write-up of {published.name}
                <ArrowUpRightIcon className="size-3.5" />
              </a>
            </p>
          )}
        </div>
      </Section>
    </main>,
    nav,
    bar,
  )
}

import { useCallback, useMemo, useRef, useState, type ReactNode } from "react"
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react"
import { DataTable, FilterBar, PageHeader, RankBar, RankLegend, Section, SiteShell, SourceNote, StatRow, f1, int, plural, scoreText, signed, signedPct, usdB, useQueryState } from "@/components/site"
import { COMPANY_SORT_CHOICES, COMPANY_SORT_KEYS, DEFAULT_COMPANY_SORT, TABLE_EDGE, companiesCsv, companyColumns, csvName } from "@/components/site/companies/columns"
import { QUAD_MEANING, QUAD_SLUG, QuadMark, quadFromSlug } from "@/components/site/companies/quad"
import { SortSelect } from "@/components/site/companies/SortSelect"
import { compareText, foldText, ordinal, searchIndex, useSearchText } from "@/components/site/companies/text"
import { shortPlace } from "@/components/site/firms/firm-data"
import { PortfolioField, type FieldCell } from "@/components/site/firms/PortfolioField"
import { Ledger } from "@/components/result/Parts"
import { Button, buttonVariants } from "@/components/ui/button"
import { href, type RouteOf } from "@/lib/route"
import { QUADRANTS, SOURCE, companiesOfFirm, firmBySlug, quadCounts, rankOf, useSiteData, type ScoredCompany, type SiteCompany } from "@/lib/site-data"
import { downloadText, hasAny, readPage, readSort, sortValue } from "@/lib/site-query"
import { cn } from "@/lib/utils"

const FILTER_KEYS = ["q", "vertical", "quad"]
const EMPTY: SiteCompany[] = []
const share = (n: number, total: number) => (total ? (n / total) * 100 : 0)
const pct = (x: number) => `${Math.round(x)}%`
const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "")
const LINK = "rounded-sm text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"

function HoldingList({ title, rows }: { title: string; rows: SiteCompany[] }) {
  return (
    <div className="min-w-0">
      <h3 className="font-sans text-[15px] font-medium text-white">{title}</h3>
      <ul className="mt-3 border-t border-[var(--hairline)]">
        {rows.map((c) => (
          <li key={c.slug} className="border-b border-[var(--hairline)]">
            <a href={href.company(c.slug)} className="press group -mx-3 flex items-center gap-4 rounded-lg px-3 py-3 outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium text-white">{c.name}</span>
                <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{[c.vertical?.name, c.quadrant].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="shrink-0 text-[15px] font-medium text-white tabular-nums">{scoreText(c.score)}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

// One firm: how it ranks, what it holds and where those holdings sit. The portfolio section pairs the field
// (every holding by durability and opportunity, the index faint behind) with the table, linked in both directions.
export default function FirmDetail({ route }: { route: RouteOf<"firm"> }) {
  const stats = useSiteData("stats")
  const firms = useSiteData("firms")
  const data = useSiteData("companies")
  const verticals = useSiteData("verticals")
  const essay = useSiteData("essay")
  const [query, setQuery] = useQueryState(route)
  const firm = firms ? firmBySlug(firms, route.slug) : undefined
  const parent = { label: "Firms", href: href.firms() }
  const sort = readSort(query, COMPANY_SORT_KEYS, DEFAULT_COMPANY_SORT)
  const quad = quadFromSlug(query.quad)
  const [text, setText] = useSearchText(query.q, (q) => setQuery({ q, page: null }))
  const [allSectors, setAllSectors] = useState(false)

  const list = data ? companiesOfFirm(data, route.slug) : EMPTY
  const columns = useMemo(() => companyColumns({ all: list, sortKey: sort.key, firmSlug: route.slug, compact: true }), [list, sort.key, route.slug])
  const view = useMemo(() => {
    if (!data) return null
    const needle = foldText(query.q ?? "").trim()
    const hay = searchIndex(list, (c) => [c.name, c.vertical?.name, c.industry, c.hq])
    const sectors = new Map<string, number>()
    const rows: SiteCompany[] = []
    for (const c of list) {
      if (needle && !hay(c).includes(needle)) continue
      const k = !quad || c.quadrant === quad
      if (k && c.vertical) sectors.set(c.vertical.slug, (sectors.get(c.vertical.slug) ?? 0) + 1)
      if (k && (!query.vertical || c.vertical?.slug === query.vertical)) rows.push(c)
    }
    const scored = rows.filter((c): c is ScoredCompany => c.quadrant !== null)
    return { rows, scored, sectors, counts: quadCounts(rows) }
  }, [data, list, query.q, query.vertical, quad])

  // linked highlight. Table to field: the row under the pointer becomes the field's mark. Field to table: the
  // rows of the position under the pointer are lit by one style rule, so the table itself never re-renders.
  const [hot, setHot] = useState<ScoredCompany | null>(null)
  const byHref = useMemo(() => new Map(list.map((c) => [href.company(c.slug), c])), [list])
  const lit = useRef<HTMLStyleElement>(null)
  const overRow = (target: EventTarget) => {
    const link = (target as HTMLElement).closest?.("tr[data-testid=table-row]")?.querySelector("a")?.getAttribute("href")
    const c = link ? byHref.get(link) : undefined
    setHot(c && c.quadrant !== null ? (c as ScoredCompany) : null)
  }
  const onActive = useCallback((cell: FieldCell | null) => {
    if (!lit.current) return
    lit.current.textContent = cell ? `${cell.items.map((c) => `[data-portfolio] tr:has(a[href="${href.company(c.slug).replace(/["\\]/g, "\\$&")}"])`).join(",")}{background:rgba(255,255,255,0.09)}` : ""
  }, [])

  const table = useMemo(
    () => (
      <DataTable
        rows={view?.rows ?? null}
        columns={columns}
        rowKey={(c) => c.slug}
        caption="Portfolio companies"
        noun={["company", "companies"]}
        sort={sort}
        onSortChange={(next) => setQuery({ sort: sortValue(next, DEFAULT_COMPANY_SORT), page: null })}
        page={readPage(query)}
        onPageChange={(page) => setQuery({ page: page > 1 ? page : null })}
        rowHref={(c) => href.company(c.slug)}
        className={`data-[testid=table-empty]:mt-6 ${TABLE_EDGE}`}
        empty={{
          title: "No holdings match these filters",
          hint: "Try a shorter search, or take a filter off.",
          action: (
            <Button variant="outline" onClick={() => setQuery({ q: null, vertical: null, quad: null, page: null })} data-testid="empty-clear" className="h-10 rounded-full border-[var(--line)] px-4 text-sm font-normal">
              Clear all filters
            </Button>
          ),
        }}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, columns, sort.key, sort.dir, query.page, setQuery],
  )

  if (firms && !firm) {
    return (
      <SiteShell current="firms" title="Firm not found" source={SOURCE.firms}>
        <PageHeader parent={parent} title="No firm at this address" lede="The link may be out of date. Every firm in the index is listed on the firms page." />
        <a href={href.firms()} className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-2 rounded-full border-[var(--line)] px-4 text-sm font-normal")} data-testid="firm-missing-link">
          See all firms
          <ArrowRightIcon className="size-4" />
        </a>
      </SiteShell>
    )
  }

  const n = firms?.all.length ?? 0
  const rank = (pick: (f: NonNullable<typeof firm>) => number | null) => (firm && firms && pick(firm) !== null ? rankOf(pick(firm)!, firms.all.map(pick)) : null)
  const rScore = rank((f) => f.avgScore)
  const rD = rank((f) => f.avgD)
  const rO = rank((f) => f.avgO)
  const place = firm ? shortPlace(firm.hq) : null
  const gapToMedian = firm?.avgScore != null && stats ? firm.avgScore - stats.medScore : null
  const lede: ReactNode = firm ? (
    <>
      {[place, firm.aum !== null ? `${usdB(firm.aum)} under management` : null].filter(Boolean).join(". ")}
      {(place || firm.aum !== null) && ". "}
      {firm.avgScore !== null && rScore !== null && (
        <span data-testid="firm-rank">
          Ranks {ordinal(rScore)} of {n} firms by the average AI score of its holdings
          {gapToMedian !== null && (Math.abs(gapToMedian) < 0.05 ? ", level with the index median." : `, ${f1(Math.abs(gapToMedian))} points ${gapToMedian > 0 ? "above" : "below"} the index median.`)}
        </span>
      )}
    </>
  ) : undefined

  const shared = list.filter((c) => c.firm.slug !== route.slug || c.co.length > 0).length
  const scoredAll = list.filter((c) => c.score !== null)
  const k = Math.min(5, Math.floor(scoredAll.length / 2))
  const partners = (() => {
    const m = new Map<string, { name: string; count: number }>()
    for (const c of list) for (const f of [c.firm, ...c.co]) if (f.slug !== route.slug) m.set(f.slug, { name: f.name, count: (m.get(f.slug)?.count ?? 0) + 1 })
    return [...m.entries()].map(([slug, v]) => ({ slug, ...v })).sort((a, b) => b.count - a.count || compareText(a.name, b.name))
  })()
  const firmQuadTotal = firm ? firm.quad.reduce((a, b) => a + b, 0) : 0
  const indexQuadTotal = stats ? stats.quad.reduce((a, b) => a + b, 0) : 0
  const sectorRows = (firm?.sectors ?? []).map(([slug, count]) => ({ slug, count, name: verticals?.bySlug.get(slug)?.name ?? "", index: verticals && stats ? share(verticals.bySlug.get(slug)?.n ?? 0, stats.companies) : null }))
  const sectorTotal = sectorRows.reduce((a, s) => a + s.count, 0)
  const sectorMax = Math.max(40, ...sectorRows.map((s) => share(s.count, sectorTotal)))
  const mos = essay?.mosFirm.points.find((p) => p.slug === route.slug)
  const alpha = essay?.alpha.find((p) => p.slug === route.slug)
  const sectorOptions = (data?.verticals ?? []).filter((v) => view?.sectors.has(v.slug) || v.slug === query.vertical).map((v) => ({ value: v.slug, label: v.name, count: view?.sectors.get(v.slug) ?? 0 })).sort((a, b) => compareText(a.label, b.label))

  return (
    <SiteShell current="firms" title={firm?.name ?? "Firm"} source={SOURCE.firms}>
      <style ref={lit} />
      <PageHeader
        parent={parent}
        title={firm?.name ?? " "}
        lede={lede}
        asOf={stats?.asOf ?? null}
        action={
          firm?.website ? (
            <a href={firm.website} target="_blank" rel="noopener noreferrer" data-testid="firm-website" className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-1.5 rounded-full border-[var(--line)] px-4 text-sm font-normal")}>
              {host(firm.website)}
              <ArrowUpRightIcon className="size-3.5 text-muted-foreground" />
            </a>
          ) : undefined
        }
      />
      <StatRow
        items={[
          { label: "Portfolio companies", value: firm?.n ?? null, note: firm && data ? (shared > 0 ? `${int(shared)} held with other firms` : "none held with other firms") : undefined, testId: "stat-portfolio" },
          { label: "Average AI score", value: firm ? (firm.avgScore ?? "n/a") : null, digits: 1, note: rScore !== null ? `${ordinal(rScore)} of ${n} firms` : undefined },
          { label: "Average durability", value: firm ? (firm.avgD ?? "n/a") : null, digits: 1, note: rD !== null ? `${ordinal(rD)} of ${n} firms` : undefined },
          { label: "Average opportunity", value: firm ? (firm.avgO ?? "n/a") : null, digits: 1, note: rO !== null ? `${ordinal(rO)} of ${n} firms` : undefined },
        ]}
      />

      <Section id="portfolio" title="Portfolio" lede="Every holding in the index, including companies held with other firms. On the field each dot is a position by durability and opportunity, with the whole index faint behind it. Pick a dot to see what sits there. On a wide screen the field and the table highlight each other.">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
          <div className="lg:sticky lg:top-20 lg:self-start">
            <PortfolioField companies={view?.scored ?? null} backdrop={stats?.cells ?? null} medD={stats?.medD ?? 66} medO={stats?.medO ?? 52.5} counts={view?.counts ?? null} mark={hot} onActive={onActive} itemHref={href.company} className="mx-auto max-w-[440px]" />
            <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">Lines mark the index medians. A larger dot is several holdings on the same scores. Tap a dot to list them.</p>
          </div>
          <div className="min-w-0" data-portfolio onPointerOver={(e) => overRow(e.target)} onPointerLeave={() => setHot(null)} onFocus={(e) => overRow(e.target)} onBlur={() => setHot(null)}>
            <FilterBar
              search={{ value: text, onChange: setText, placeholder: "Search holdings", label: "Search holdings by name, sector, industry or city" }}
              selects={[
                { key: "vertical", all: "All sectors", value: query.vertical, options: sectorOptions, onChange: (vertical) => setQuery({ vertical, page: null }) },
                { key: "quad", all: "All quadrants", value: query.quad, options: QUADRANTS.map((q) => ({ value: QUAD_SLUG[q], label: q })), onChange: (next) => setQuery({ quad: next, page: null }) },
              ]}
              onClear={hasAny(query, FILTER_KEYS) ? () => setQuery({ q: null, vertical: null, quad: null, page: null }) : undefined}
            />
            <div className="flex items-center justify-between gap-3 pt-4 md:hidden">
              <p className="text-[13px] text-muted-foreground tabular-nums">{view ? plural(view.rows.length, "company", "companies") : "Loading companies"}</p>
              <SortSelect sort={sort} choices={COMPANY_SORT_CHOICES} onChange={(next) => setQuery({ sort: sortValue(next, DEFAULT_COMPANY_SORT), page: null })} />
            </div>
            <div className="mt-2 md:mt-4">{table}</div>
            <p className="mt-5 text-[13px] text-muted-foreground">
              <button type="button" disabled={!view?.rows.length} onClick={() => view && firm && downloadText(csvName(firm.name, query.vertical, query.quad, query.q), companiesCsv(view.rows, columns, sort))} data-testid="download-csv" className={cn(LINK, "disabled:opacity-50")}>
                Download these rows as CSV
              </button>
            </p>
          </div>
        </div>
      </Section>

      <Section id="shape" title="Shape against the index" lede="How the holdings split across the four quadrants and across sectors. The tick on each bar is the same share for the index as a whole, so a bar past its tick is an overweight.">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="font-sans text-[15px] font-medium text-white">Quadrants</h3>
            <ul className="mt-2">
              {QUADRANTS.map((q, i) => (
                <li key={q}>
                  <RankBar label={<><QuadMark quadrant={q} className="mr-2 inline-grid" />{q}</>} name={q} value={firm ? share(firm.quad[i], firmQuadTotal) : 0} max={70} valueText={firm ? pct(share(firm.quad[i], firmQuadTotal)) : ""} note={firm ? `${plural(firm.quad[i], "company", "companies")}. ${QUAD_MEANING[q]}` : undefined} reference={stats ? { value: Math.round(share(stats.quad[i], indexQuadTotal)), label: "Index share, percent" } : undefined} testId={`quad-share-${QUAD_SLUG[q]}`} />
                </li>
              ))}
            </ul>
            <RankLegend label="Share of the whole index" value="" className="mt-3" />
          </div>
          <div className="min-w-0">
            <h3 className="font-sans text-[15px] font-medium text-white">Sectors</h3>
            <ul className="mt-2">
              {(allSectors ? sectorRows : sectorRows.slice(0, 4)).map((s) => (
                <li key={s.slug}>
                  <RankBar label={s.name} value={share(s.count, sectorTotal)} max={sectorMax} valueText={pct(share(s.count, sectorTotal))} note={plural(s.count, "company", "companies")} reference={s.index !== null ? { value: Math.round(s.index), label: "Index share, percent" } : undefined} href={href.sector(s.slug)} />
                </li>
              ))}
            </ul>
            {sectorRows.length > 4 && (
              <button type="button" onClick={() => setAllSectors((v) => !v)} aria-expanded={allSectors} data-testid="sectors-toggle" className={cn(LINK, "mt-3 text-[13px]")}>
                {allSectors ? "Show the largest four" : `Show all ${sectorRows.length} sectors`}
              </button>
            )}
          </div>
        </div>
      </Section>

      {k >= 2 && (
        <Section id="holdings" title="Strongest and weakest holdings" lede="By Ciridae's AI score, the geometric mean of durability and opportunity.">
          <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
            <HoldingList title="Highest AI scores" rows={scoredAll.slice(0, k)} />
            <HoldingList title="Lowest AI scores" rows={scoredAll.slice(-k).reverse()} />
          </div>
        </Section>
      )}

      {partners.length > 0 && (
        <Section id="partners" title="Co-investors" lede={`Firms that hold at least one company together with ${firm?.name ?? "this firm"}, by the number of shared holdings.`}>
          <ul className="grid gap-x-16 sm:grid-cols-2 lg:grid-cols-3">
            {partners.slice(0, 12).map((p) => (
              <li key={p.slug} className="border-b border-[var(--hairline)]">
                <a href={href.firm(p.slug)} className="press -mx-3 flex items-baseline justify-between gap-4 rounded-lg px-3 py-3 outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="truncate text-[15px] text-white">{p.name}</span>
                  <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{int(p.count)} shared</span>
                </a>
              </li>
            ))}
          </ul>
          {partners.length > 12 && <p className="mt-4 text-[13px] text-muted-foreground">And {int(partners.length - 12)} more with one or two shared holdings each.</p>}
        </Section>
      )}

      {(mos || alpha) && (
        <Section
          id="essay"
          title="In the On Transformation essay"
          lede="Ciridae's essay compares each firm's margin of safety, average durability minus average opportunity, with how the public comparables of its holdings traded. These figures are from the essay's own snapshot of March 2026, so the company count differs from today's."
          action={
            <a href={href.essay()} className={cn(buttonVariants({ variant: "outline" }), "h-10 gap-2 rounded-full border-[var(--line)] px-4 text-sm font-normal")} data-testid="firm-essay-link">
              Read the report
              <ArrowRightIcon className="size-4" />
            </a>
          }
        >
          <Ledger
            className="max-w-[560px]"
            rows={[
              ...(mos ? [{ label: "Holdings in the essay's snapshot", value: int(mos.n) }, { label: "Margin of safety", value: signed(mos.gap), note: "average durability minus average opportunity" }, { label: "Public comparables, 6 month return", value: signedPct(mos.compReturn6m), note: "average across the comparables of its holdings" }] : []),
              ...(alpha ? [{ label: "Margin of safety beyond its sector mix", value: signed(alpha.alpha), note: `its sectors alone would give ${signed(alpha.sectorBeta)}` }] : []),
            ]}
          />
        </Section>
      )}

      <SourceNote href={SOURCE.firms} className="mt-2">
        Ciridae lists firms on one table and has no page per firm. Scores and firm averages are Ciridae's, as published on
      </SourceNote>
    </SiteShell>
  )
}

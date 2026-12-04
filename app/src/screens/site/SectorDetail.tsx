import { useCallback, useEffect, useMemo, useRef, useState, type FocusEvent, type MouseEvent } from "react"
import { ArrowRightIcon } from "lucide-react"
import { DataTable, FilterBar, Figure, PageHeader, RankBar, RankLegend, Section, SiteShell, SourceNote, StatRow, int, scoreText, signedPct, useQueryState, type Column } from "@/components/site"
import { QuadrantMap, cellsOf, cellsOfStats, type MapItem, type MapMark } from "@/components/site/chart/QuadrantMap"
import { Segmented } from "@/components/site/chart/Segmented"
import { QUAD_COLOR, QUAD_SLUG, ordinal, quadFromSlug, quadShares } from "@/components/site/chart/quadrants"
import { CompanyList } from "@/components/site/sector/CompanyList"
import { href, type RouteOf } from "@/lib/route"
import { QUADRANTS, SOURCE, companiesOfVertical, longDate, quadCounts, rankOf, useSiteData, verticalBySlug, type ScoredCompany, type SiteCompany, type SiteVertical } from "@/lib/site-data"
import { hasAny, matchesText, readPage, readSort, sortValue, type SortState } from "@/lib/site-query"

const DEFAULT_SORT: SortState = { key: "score", dir: "desc" }
const COLUMNS: Column<SiteCompany>[] = [
  {
    key: "name",
    header: "Company",
    primary: true,
    sort: (c) => c.name,
    cell: (c) => (
      <>
        <span className="block truncate">{c.name}</span>
        <span className="block truncate text-[13px] font-normal text-muted-foreground sm:hidden">{c.firm.name}</span>
      </>
    ),
  },
  { key: "firm", header: "Lead firm", sort: (c) => c.firm.name, cell: (c) => c.firm.name, hideBelow: "sm", className: "max-w-[170px] truncate" },
  { key: "d", header: "Durability", align: "right", sort: (c) => c.d, cell: (c) => c.d ?? "", hideBelow: "md" },
  { key: "o", header: "Opportunity", align: "right", sort: (c) => c.o, cell: (c) => c.o ?? "", hideBelow: "md" },
  { key: "score", header: "AI score", align: "right", sort: (c) => c.score, cell: (c) => <span className={c.score === null ? "text-muted-foreground" : "font-medium text-white"}>{scoreText(c.score)}</span> },
]
const SORT_KEYS = COLUMNS.filter((c) => c.sort).map((c) => c.key)
const PRESETS = [
  { value: "score", label: "Highest score" },
  { value: "d", label: "Most durable" },
  { value: "o", label: "Most opportunity" },
] as const
const FILTER_KEYS = ["q", "firm", "industry", "quad"]
const FIRMS_SHOWN = 5
const LINK = "press inline-flex items-center gap-1.5 rounded-sm text-sm text-white outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"

// One sector: where it ranks, how it compares with the index, who owns it, and every company in it. The map on
// the left stays in view on a wide screen and is tied to the lists: point at a company row and its dot is ringed
// on the map, point at a dot and its rows light up in the table.
export default function SectorDetail({ route }: { route: RouteOf<"sector"> }) {
  const stats = useSiteData("stats")
  const verticals = useSiteData("verticals")
  const data = useSiteData("companies")
  const [query, setQuery] = useQueryState(route)
  const sector = verticals ? verticalBySlug(verticals, route.slug) : undefined
  const parent = { label: "All sectors", href: href.index({ s: "sectors" }) }
  const lists = useRef<HTMLDivElement>(null)
  const [mark, setMark] = useState<MapMark | null>(null)

  const all = useMemo(() => (data && sector ? companiesOfVertical(data, sector.slug) : null), [data, sector])
  const scored = useMemo(() => (all ? all.filter((c): c is ScoredCompany => c.quadrant !== null) : null), [all])
  const sort = readSort(query, SORT_KEYS, DEFAULT_SORT)
  const quad = quadFromSlug(query.quad)
  const firm = all?.some((c) => c.firm.slug === query.firm || c.co.some((f) => f.slug === query.firm)) ? query.firm : undefined
  const industry = all?.some((c) => c.industry === query.industry) ? query.industry : undefined
  const rows = useMemo(() => {
    if (!all) return null
    return all.filter((c) => (!firm || c.firm.slug === firm || c.co.some((f) => f.slug === firm)) && (!industry || c.industry === industry) && (!quad || c.quadrant === quad) && matchesText(query.q, c.name, c.firm.name))
  }, [all, firm, industry, quad, query.q])
  const filtered = hasAny(query, FILTER_KEYS)

  // the map shows the rows the table shows, over the whole index
  const cells = useMemo(() => (rows ? cellsOf(rows.filter((c): c is ScoredCompany => c.quadrant !== null)) : null), [rows])
  const backdrop = useMemo(() => (stats ? cellsOfStats(stats.cells) : null), [stats])
  const counts = useMemo(() => (rows ? quadCounts(rows) : (sector?.quad ?? null)), [rows, sector])

  const ranks = useMemo(() => {
    if (!sector || !verticals) return null
    const of = (pick: (v: SiteVertical) => number) => rankOf(pick(sector), verticals.all.map(pick))
    return { score: of((v) => v.medScore), d: of((v) => v.medD), o: of((v) => v.medO), n: verticals.all.length }
  }, [sector, verticals])

  const firmNames = useMemo(() => new Map((data?.firms ?? []).map((f) => [f.slug, f.name])), [data])
  const firmOptions = useMemo(() => {
    if (!all) return []
    const seen = new Map<string, number>()
    for (const c of all) for (const f of [c.firm, ...c.co]) seen.set(f.slug, (seen.get(f.slug) ?? 0) + 1)
    return [...seen].sort((a, b) => b[1] - a[1]).map(([slug, count]) => ({ value: slug, label: firmNames.get(slug) ?? slug, count }))
  }, [all, firmNames])
  const industryOptions = useMemo(() => (sector?.industries ?? []).map(([name, count]) => ({ value: name, label: name, count })), [sector])
  const top = useMemo(() => (scored ? scored.slice(0, 5) : null), [scored])
  const bottom = useMemo(() => (scored ? scored.slice(-5).reverse() : null), [scored])

  // rows to map: any link to a company inside the lists marks that company's dot while it is hovered or focused
  const bySlugHref = useMemo(() => new Map((all ?? []).map((c) => [href.company(c.slug), c])), [all])
  const point = (e: MouseEvent<HTMLDivElement> | FocusEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement
    const link = el.closest("tr")?.querySelector<HTMLAnchorElement>("a[href]") ?? el.closest<HTMLAnchorElement>("a[data-company]")
    const c = link ? bySlugHref.get(link.getAttribute("href") ?? "") : undefined
    setMark((cur) => (c && c.d !== null && c.o !== null ? (cur?.label === c.name ? cur : { d: c.d, o: c.o, label: c.name }) : null))
  }
  // map to rows: the companies under the pointer get their table rows lit, if they are on the page shown
  const lit = useRef<HTMLElement[]>([])
  const onActive = useCallback((items: MapItem[] | null) => {
    for (const el of lit.current) el.removeAttribute("data-lit")
    lit.current = []
    if (!items || !lists.current) return
    const wanted = new Set(items.map((it) => href.company(it.slug)))
    for (const a of lists.current.querySelectorAll<HTMLAnchorElement>("tr a[href], a[data-company]")) {
      if (!wanted.has(a.getAttribute("href") ?? "")) continue
      const row = a.closest<HTMLElement>("tr") ?? a
      row.setAttribute("data-lit", "true")
      lit.current.push(row)
    }
  }, [])
  useEffect(() => setMark(null), [route.slug])

  if (verticals && !sector) {
    return (
      <SiteShell current="index" title="Sector not found" source={SOURCE.home}>
        <PageHeader parent={parent} title="No sector at this address" lede="The link may be out of date. All 27 sectors are listed on the index page." />
        <a href={parent.href} className={LINK} data-testid="sector-missing-link">
          See the sector ranking
          <ArrowRightIcon className="size-3.5" />
        </a>
      </SiteShell>
    )
  }

  const shares = sector ? quadShares(sector.quad) : null
  const indexShares = stats ? quadShares(stats.quad) : null
  const showAllFirms = query.view === "all"
  const firmRows = sector ? (showAllFirms ? sector.firms : sector.firms.slice(0, FIRMS_SHOWN)) : null
  const lede =
    sector && ranks
      ? `Ranks ${ordinal(ranks.score)} of ${ranks.n} sectors by median AI score, ${ordinal(ranks.d)} on durability and ${ordinal(ranks.o)} on opportunity. ${int(sector.n)} companies in the index.`
      : undefined
  const preset = sort.dir === "desc" && PRESETS.some((p) => p.value === sort.key) ? (sort.key as (typeof PRESETS)[number]["value"]) : undefined

  return (
    <SiteShell current="index" title={sector?.name ?? "Sector"} source={SOURCE.companies}>
      <PageHeader parent={parent} title={sector?.name ?? " "} lede={lede} asOf={stats?.asOf ?? null} />
      <StatRow
        items={[
          { label: "Companies", value: sector?.n ?? null, note: sector && stats ? `${((sector.n / stats.companies) * 100).toFixed(1)}% of the index` : undefined, testId: "stat-companies" },
          { label: "Median AI score", value: sector?.medScore ?? null, digits: 1, note: stats ? `index median ${stats.medScore}` : undefined, testId: "stat-score" },
          { label: "Median durability", value: sector?.medD ?? null, digits: 1, note: stats ? `index median ${stats.medD}` : undefined },
          { label: "Median opportunity", value: sector?.medO ?? null, digits: 1, note: stats ? `index median ${stats.medO}` : undefined },
        ]}
      />
      <div className="xl:grid xl:grid-cols-[minmax(0,460px)_minmax(0,1fr)] xl:gap-x-16">
        <div className="self-start pt-10 max-xl:pb-10 sm:pt-14 xl:sticky xl:top-14">
          <Figure
            title={sector ? `Where ${sector.name} sits` : "Where the sector sits"}
            caption={filtered ? "The companies matching the filters, in color, over every scored company in the index." : "Its companies in color, over every scored company in the index. Point at a company in the lists to find it here."}
          >
            <QuadrantMap cells={cells} backdrop={backdrop} medD={stats?.medD ?? 66} medO={stats?.medO ?? 52.5} counts={counts} mark={mark} itemHref={href.company} onActive={onActive} plotClassName="h-[340px] sm:h-[420px]" testId="sector-map" />
          </Figure>
        </div>
        <div ref={lists} onMouseOver={point} onMouseLeave={() => setMark(null)} onFocus={point} onBlur={() => setMark(null)} className="min-w-0 [&_[data-lit=true]]:bg-white/[0.08]" data-testid="sector-lists" data-mark={mark?.label ?? ""}>
          <Section id="index" title="Against the index" lede="The sector's medians beside the same figures for every scored company." className="max-xl:border-t xl:border-t-0">
            <ul>
              {sector && ranks && stats
                ? (
                    [
                      ["Median AI score", sector.medScore, stats.medScore, ranks.score],
                      ["Median durability", sector.medD, stats.medD, ranks.d],
                      ["Median opportunity", sector.medO, stats.medO, ranks.o],
                    ] as const
                  ).map(([label, value, ref, rank]) => (
                    <li key={label}>
                      <RankBar label={label} note={`${ordinal(rank)} of ${ranks.n} sectors`} value={value} reference={{ value: ref, label: "Index median" }} testId={`against-${label.split(" ").pop()}`} />
                    </li>
                  ))
                : null}
            </ul>
            <RankLegend label="Tick marks the index median" value="" className="mt-2" />
            <h3 className="mt-10 text-[15px] font-medium text-white">Quadrant split</h3>
            <p className="mt-1 text-sm text-muted-foreground">Share of the sector's scored companies in each group. The tick is that group's share of the whole index.</p>
            <ul className="mt-3" data-testid="quadrant-split">
              {sector && shares && indexShares
                ? QUADRANTS.map((q, i) => (
                    <li key={q}>
                      <RankBar
                        name={q}
                        label={
                          <span className="flex items-center gap-2">
                            <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: QUAD_COLOR[q] }} />
                            {q}
                          </span>
                        }
                        note={`${int(sector.quad[i])} companies`}
                        value={shares[i]}
                        valueText={`${Math.round(shares[i])}%`}
                        reference={{ value: Number(indexShares[i].toFixed(1)), label: "Index share" }}
                        href={`${href.sector(sector.slug)}?quad=${QUAD_SLUG[q]}`}
                        testId={`split-${QUAD_SLUG[q]}`}
                      />
                    </li>
                  ))
                : null}
            </ul>
          </Section>
          <Section id="extremes" title="Highest and lowest scores" lede="The five companies at each end of the sector by AI score.">
            <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
              <CompanyList title="Highest" companies={top} testId="sector-top" />
              <CompanyList title="Lowest" companies={bottom} testId="sector-bottom" />
            </div>
          </Section>
          <Section
            id="firms"
            title="Most active firms"
            lede="Firms with the most companies in this sector, as lead or co-sponsor."
            action={
              sector && sector.firms.length > FIRMS_SHOWN ? (
                <button type="button" onClick={() => setQuery({ view: showAllFirms ? null : "all" })} className={`${LINK} cursor-pointer`} data-testid="firms-toggle">
                  {showAllFirms ? `Show top ${FIRMS_SHOWN}` : `Show top ${sector.firms.length}`}
                </button>
              ) : undefined
            }
          >
            <ol data-testid="sector-firms">
              {firmRows
                ? firmRows.map(([slug, count], i) => (
                    <li key={slug}>
                      <RankBar rank={i + 1} label={firmNames.get(slug) ?? slug} value={count} max={sector!.firms[0][1]} valueText={`${int(count)}`} href={href.firm(slug)} testId={`sector-firm-${i}`} />
                    </li>
                  ))
                : null}
            </ol>
            {sector?.comps && stats?.comps.asOf && (
              <p className="mt-8 max-w-[62ch] text-sm leading-relaxed text-muted-foreground tabular-nums" data-testid="sector-comps">
                {int(sector.comps.n)} public companies are used as comparables for this sector.
                {sector.comps.move6m !== null ? ` Their shares moved ${signedPct(sector.comps.move6m)} on average over six months, on market data from ${longDate(stats.comps.asOf)}, which is older than the scores.` : ""}{" "}
                <a href={href.publicComps({ vertical: sector.slug })} className="rounded-sm text-[#c9cfda] underline decoration-white/25 underline-offset-4 outline-none hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
                  See the public comps
                </a>
              </p>
            )}
          </Section>
          <Section id="companies" title="Every company" lede={sector ? `All ${int(sector.n)} ${sector.name} companies in the index. Open a row for the full read.` : undefined}>
            <FilterBar
              search={{ value: query.q ?? "", onChange: (q) => setQuery({ q, page: null }), placeholder: "Search this sector", label: "Search companies or firms in this sector" }}
              className="[&>*]:lg:max-w-none"
            />
            {/* selects on their own row: this column is too narrow for search and three selects side by side */}
            <FilterBar
              className="mt-2.5"
              selects={[
                { key: "firm", all: "All firms", value: firm, options: firmOptions, onChange: (v) => setQuery({ firm: v, page: null }) },
                { key: "industry", all: "All industries", value: industry, options: industryOptions, onChange: (v) => setQuery({ industry: v, page: null }) },
                { key: "quad", all: "All quadrants", value: query.quad, options: QUADRANTS.map((q, i) => ({ value: QUAD_SLUG[q], label: q, count: sector?.quad[i] })), onChange: (v) => setQuery({ quad: v, page: null }) },
              ]}
              onClear={filtered ? () => setQuery({ q: null, firm: null, industry: null, quad: null, page: null }) : undefined}
            />
            <Segmented value={preset ?? ("" as "score")} options={PRESETS} onChange={(v) => setQuery({ sort: sortValue({ key: v, dir: "desc" }, DEFAULT_SORT), page: null })} label="Order companies by" testId="preset" className="mt-4 mb-2" />
            <DataTable
              rows={rows}
              columns={COLUMNS}
              rowKey={(c) => c.slug}
              caption={sector ? `${sector.name} companies in the AI Transformation Index` : "Companies in this sector"}
              noun={["company", "companies"]}
              sort={sort}
              onSortChange={(next) => setQuery({ sort: sortValue(next, DEFAULT_SORT), page: null })}
              page={readPage(query)}
              onPageChange={(page) => setQuery({ page: page > 1 ? page : null })}
              rowHref={(c) => href.company(c.slug)}
              empty={{ title: "No companies match these filters", hint: "Try a shorter search, or clear a filter." }}
            />
          </Section>
        </div>
      </div>
      <SourceNote href={SOURCE.companies} className="mt-4" />
    </SiteShell>
  )
}

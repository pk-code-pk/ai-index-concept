import { useCallback, useMemo, useRef } from "react"
import { DownloadIcon } from "lucide-react"
import { DataTable, FilterBar, PageHeader, SiteShell, SourceNote, plural, useQueryState } from "@/components/site"
import { COMPANY_SORT_CHOICES, COMPANY_SORT_KEYS, DEFAULT_COMPANY_SORT, TABLE_EDGE, companiesCsv, companyColumns, csvName } from "@/components/site/companies/columns"
import { CompanyPeek } from "@/components/site/companies/CompanyPeek"
import { QuadFilter } from "@/components/site/companies/QuadFilter"
import { QUAD_SLUG, quadFromSlug } from "@/components/site/companies/quad"
import { SortSelect } from "@/components/site/companies/SortSelect"
import { compareText, foldText, searchIndex, useSearchText } from "@/components/site/companies/text"
import { Button } from "@/components/ui/button"
import { href, type RouteOf } from "@/lib/route"
import { QUADRANTS, SOURCE, useSiteData, type QuadCounts, type SiteCompany } from "@/lib/site-data"
import { downloadText, hasAny, readPage, readSort, sortValue } from "@/lib/site-query"

const FILTER_KEYS = ["q", "firm", "vertical", "industry", "quad"]
const CLEAR = { q: null, firm: null, vertical: null, industry: null, quad: null, page: null }
const EMPTY: SiteCompany[] = []

// The explorer: all 5,976 companies, filtered by text, firm, sector, industry and quadrant. Every control writes
// to the route query, so a view is a link. One pass over the rows per change gives the visible rows and the
// count behind every option in every filter (each counted with the other filters applied).
export default function Companies({ route }: { route: RouteOf<"companies"> }) {
  const stats = useSiteData("stats")
  const data = useSiteData("companies")
  const [query, setQuery] = useQueryState(route)
  const sort = readSort(query, COMPANY_SORT_KEYS, DEFAULT_COMPANY_SORT)
  const quad = quadFromSlug(query.quad)
  const [text, setText] = useSearchText(query.q, (q) => setQuery({ q, page: null }))
  const all = data?.all ?? EMPTY
  const columns = useMemo(() => companyColumns({ all, sortKey: sort.key }), [all, sort.key])

  const view = useMemo(() => {
    if (!data) return null
    const needle = foldText(query.q ?? "").trim()
    const hay = searchIndex(data.all, (c) => [c.name, c.firm.name, ...c.co.map((f) => f.name), c.hq])
    const rows: SiteCompany[] = []
    const firms = new Map<string, number>()
    const verticals = new Map<string, number>()
    const industries = new Map<string, number>()
    const quads: QuadCounts = [0, 0, 0, 0]
    let total = 0
    let unscored = 0
    const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)
    for (const c of data.all) {
      if (needle && !hay(c).includes(needle)) continue
      const f = !query.firm || c.firm.slug === query.firm || c.co.some((x) => x.slug === query.firm)
      const v = !query.vertical || c.vertical?.slug === query.vertical
      const i = !query.industry || c.industry === query.industry
      const k = !quad || c.quadrant === quad
      if (v && i && k) {
        bump(firms, c.firm.slug)
        for (const x of c.co) bump(firms, x.slug)
      }
      if (f && i && k && c.vertical) bump(verticals, c.vertical.slug)
      if (f && v && k && c.industry) bump(industries, c.industry)
      if (f && v && i) {
        total++
        if (c.quadrant) quads[QUADRANTS.indexOf(c.quadrant)]++
        if (k) {
          rows.push(c)
          if (c.score === null) unscored++
        }
      }
    }
    return { rows, firms, verticals, industries, quads, total, unscored }
  }, [data, query.q, query.firm, query.vertical, query.industry, quad])

  // option lists in A to Z order, sorted once
  const lists = useMemo(() => {
    if (!data) return null
    const az = (a: { label: string }, b: { label: string }) => compareText(a.label, b.label)
    return {
      firm: data.firms.map((f) => ({ value: f.slug, label: f.name })).sort(az),
      vertical: data.verticals.map((v) => ({ value: v.slug, label: v.name })).sort(az),
      industry: data.industries.map((i) => ({ value: i, label: i })).sort(az),
    }
  }, [data])
  // an option stays in its list while it would return rows, and always while it is the one selected
  const options = useMemo(() => {
    if (!lists || !view) return { firm: [], vertical: [], industry: [] }
    const facet = (list: { value: string; label: string }[], counts: Map<string, number>, selected: string | undefined) =>
      list.filter((o) => counts.has(o.value) || o.value === selected).map((o) => ({ ...o, count: counts.get(o.value) ?? 0 }))
    return { firm: facet(lists.firm, view.firms, query.firm), vertical: facet(lists.vertical, view.verticals, query.vertical), industry: facet(lists.industry, view.industries, query.industry) }
  }, [lists, view, query.firm, query.vertical, query.industry])

  const filtered = hasAny(query, FILTER_KEYS)
  const clear = () => setQuery(CLEAR)
  const download = () => {
    if (!view?.rows.length) return
    const firm = data?.firms.find((f) => f.slug === query.firm)?.name
    downloadText(csvName(firm, query.vertical, query.industry, query.quad, query.q), companiesCsv(view.rows, columns, sort))
  }
  const shown = view?.rows.length ?? null
  const table = useRef<HTMLDivElement>(null)
  const byHref = useMemo(() => new Map(all.map((c) => [href.company(c.slug), c])), [all])
  const lookup = useCallback((link: string) => byHref.get(link), [byHref])

  return (
    <SiteShell current="companies" title="Companies" source={SOURCE.companies}>
      <PageHeader title="Companies" lede="Every investor-backed company in the index, with Ciridae's durability, opportunity and AI scores. Filter to a slice, download it, or open a row for the full read on that company." asOf={stats?.asOf ?? null} />
      <FilterBar
        search={{ value: text, onChange: setText, placeholder: "Search company, firm or city", label: "Search by company, firm or city" }}
        selects={[
          { key: "firm", all: "All firms", value: query.firm, options: options.firm, onChange: (firm) => setQuery({ firm, page: null }) },
          { key: "vertical", all: "All sectors", value: query.vertical, options: options.vertical, onChange: (vertical) => setQuery({ vertical, page: null }) },
          { key: "industry", all: "All industries", value: query.industry, options: options.industry, onChange: (industry) => setQuery({ industry, page: null }) },
        ]}
        onClear={filtered ? clear : undefined}
      />
      <div className="mt-5 flex items-center justify-between gap-4 border-b border-[var(--hairline)] sm:mt-6">
        <QuadFilter value={quad} counts={view?.quads ?? null} total={view?.total ?? null} onChange={(next) => setQuery({ quad: next ? QUAD_SLUG[next] : null, page: null })} />
        <Button variant="ghost" onClick={download} disabled={!shown} aria-label={shown ? `Download ${plural(shown, "company", "companies")} as CSV` : "Download CSV"} data-testid="download-csv" className="-mr-2 h-9 shrink-0 gap-1.5 rounded-full px-2.5 text-[13px] font-normal text-muted-foreground hover:text-white sm:-mr-3 sm:px-3">
          <DownloadIcon className="size-3.5" />
          <span className="hidden sm:inline">Download CSV</span>
        </Button>
      </div>
      <div className="flex items-center justify-between gap-3 pt-4 pb-1 md:hidden">
        <p className="text-[13px] text-muted-foreground tabular-nums" data-testid="result-count">
          {shown === null ? "Loading companies" : plural(shown, "company", "companies")}
        </p>
        <SortSelect sort={sort} choices={COMPANY_SORT_CHOICES} onChange={(next) => setQuery({ sort: sortValue(next, DEFAULT_COMPANY_SORT), page: null })} />
      </div>
      <div ref={table} data-peek-root className="[&_tr]:scroll-mt-20 [&_tr]:scroll-mb-28">
      <DataTable
        rows={view?.rows ?? null}
        columns={columns}
        rowKey={(c) => c.slug}
        caption="Companies in the AI Transformation Index"
        noun={["company", "companies"]}
        sort={sort}
        onSortChange={(next) => setQuery({ sort: sortValue(next, DEFAULT_COMPANY_SORT), page: null })}
        page={readPage(query)}
        onPageChange={(page) => setQuery({ page: page > 1 ? page : null })}
        rowHref={(c) => href.company(c.slug)}
        className={`data-[testid=table-empty]:mt-6 ${TABLE_EDGE}`}
        empty={{
          title: "No companies match these filters",
          hint: "Try a shorter search, or take one filter off. The counts beside each option show what is left in it.",
          action: (
            <Button variant="outline" onClick={clear} data-testid="empty-clear" className="h-10 rounded-full border-[var(--line)] px-4 text-sm font-normal">
              Clear all filters
            </Button>
          ),
        }}
      />
      </div>
      <CompanyPeek root={table} lookup={lookup} medD={stats?.medD ?? 66} medO={stats?.medO ?? 52.5} />
      <p className="mt-6 hidden text-[13px] text-muted-foreground lg:block">
        Move through the rows with J and K or the arrow keys, and press Enter to open one. The bar at the bottom reads out the current row.
      </p>
      <div className="mt-8 space-y-2 lg:mt-3">
      {view && view.unscored > 0 && (
        <p className="max-w-[70ch] text-[13px] leading-relaxed text-muted-foreground" data-testid="unscored-note">
          {plural(view.unscored, "company", "companies")} in this view {view.unscored === 1 ? "is" : "are"} listed without scores: Ciridae has not published a durability or opportunity rating for {view.unscored === 1 ? "it" : "them"}, so {view.unscored === 1 ? "it has" : "they have"} no sector or quadrant either. Unscored companies sort last.
        </p>
      )}
      <SourceNote href={SOURCE.companies} />
      </div>
    </SiteShell>
  )
}

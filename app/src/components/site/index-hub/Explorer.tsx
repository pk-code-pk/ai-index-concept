import { useEffect, useMemo, useState } from "react"
import { DownloadIcon } from "lucide-react"
import { toast } from "sonner"
import { DataTable, FilterBar, Section, SourceNote, int, plural, scoreText, sortRows, type Column } from "@/components/site"
import { QUAD_COLOR } from "@/components/site/chart/quadrants"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { href, type Query } from "@/lib/route"
import { SOURCE, type CompaniesData, type SiteCompany, type SiteStats } from "@/lib/site-data"
import { downloadText, matchesText, readPage, readSort, sortValue, toCsv, type QueryPatch, type SortState } from "@/lib/site-query"

// The AI score range rides in the `sector` key for now, as "60-80": it is the one free key the hub has (sector
// drill-downs became their own pages). Asked for in the builder report: add "score" to SITE_KEYS.index in
// lib/route.ts, then change this constant.
export const SCORE_KEY = "sector"
const PREVIEW = 25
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
  { key: "firm", header: "Lead firm", sort: (c) => c.firm.name, cell: (c) => c.firm.name, hideBelow: "sm", className: "max-w-[200px] truncate" },
  { key: "vertical", header: "Sector", sort: (c) => c.vertical?.name ?? null, cell: (c) => c.vertical?.name ?? "", hideBelow: "lg", className: "max-w-[190px] truncate" },
  { key: "d", header: "Durability", align: "right", sort: (c) => c.d, cell: (c) => c.d ?? "", hideBelow: "md" },
  { key: "o", header: "Opportunity", align: "right", sort: (c) => c.o, cell: (c) => c.o ?? "", hideBelow: "md" },
  { key: "score", header: "AI score", align: "right", sort: (c) => c.score, cell: (c) => <span className={c.score === null ? "text-muted-foreground" : "font-medium text-white"}>{scoreText(c.score)}</span> },
  {
    key: "quad",
    header: "Quadrant",
    hideBelow: "lg",
    cell: (c) =>
      c.quadrant ? (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <span aria-hidden="true" className="size-2 rounded-full" style={{ background: QUAD_COLOR[c.quadrant] }} />
          {c.quadrant}
        </span>
      ) : (
        ""
      ),
  },
]
const SORT_KEYS = COLUMNS.filter((c) => c.sort).map((c) => c.key)
const CSV_COLUMNS = ["company", "slug", "lead_firm", "co_sponsors", "sector", "industry", "hq", "domain", "durability", "opportunity", "ai_score", "quadrant", "comp_return_6m_pct", "comp_return_since_cowork_pct"]
const csvRow = (c: SiteCompany) => [c.name, decodeURIComponent(c.slug), c.firm.name, c.co.map((f) => f.name).join("; "), c.vertical?.name, c.industry, c.hq, c.domain, c.d, c.o, c.score, c.quadrant, c.ret6m, c.retCowork]

function readRange(raw: string | undefined): [number, number] | null {
  const m = /^(\d{1,3})-(\d{1,3})$/.exec(raw ?? "")
  if (!m) return null
  const lo = Number(m[1])
  const hi = Number(m[2])
  return lo < hi && hi <= 100 && !(lo === 0 && hi === 100) ? [lo, hi] : null
}

/**
 * The data explorer: filter the whole index, look at a preview, and take the matching rows away as a CSV file that
 * is built in the browser (no request leaves the page). Every filter, the sort and the page ride in the query.
 */
export function Explorer({ stats, data, query, setQuery }: { stats: SiteStats | null; data: CompaniesData | null; query: Query; setQuery: (patch: QueryPatch) => void }) {
  const sort = readSort(query, SORT_KEYS, DEFAULT_SORT)
  const committed = useMemo(() => readRange(query[SCORE_KEY]), [query])
  const [draft, setDraft] = useState<[number, number]>(committed ?? [0, 100])
  useEffect(() => setDraft(committed ?? [0, 100]), [committed])
  const ranged = draft[0] > 0 || draft[1] < 100

  const firm = data?.firms.some((f) => f.slug === query.firm) ? query.firm : undefined
  const vertical = data?.verticals.some((v) => v.slug === query.vertical) ? query.vertical : undefined
  const industry = data?.industries.includes(query.industry ?? "") ? query.industry : undefined

  const rows = useMemo(() => {
    if (!data) return null
    return data.all.filter(
      (c) =>
        (!firm || c.firm.slug === firm || c.co.some((f) => f.slug === firm)) &&
        (!vertical || c.vertical?.slug === vertical) &&
        (!industry || c.industry === industry) &&
        // a score range leaves out the companies that have no score
        (!ranged || (c.score !== null && c.score >= draft[0] && c.score <= draft[1])) &&
        matchesText(query.q, c.name, c.firm.name),
    )
  }, [data, firm, vertical, industry, ranged, draft, query.q])

  const industries = useMemo(() => {
    if (!data) return []
    if (!vertical) return data.industries.map((i) => ({ value: i, label: i }))
    const seen = new Map<string, number>()
    for (const c of data.byVertical.get(vertical) ?? []) if (c.industry) seen.set(c.industry, (seen.get(c.industry) ?? 0) + 1)
    return [...seen].sort((a, b) => b[1] - a[1]).map(([i, count]) => ({ value: i, label: i, count }))
  }, [data, vertical])
  const firms = useMemo(() => (data?.firms ?? []).map((f) => ({ value: f.slug, label: f.name })).sort((a, b) => a.label.localeCompare(b.label)), [data])
  const sectors = useMemo(() => (data?.verticals ?? []).map((v) => ({ value: v.slug, label: v.name, count: data?.byVertical.get(v.slug)?.length })).sort((a, b) => a.label.localeCompare(b.label)), [data])

  const anyFilter = !!(query.q || firm || vertical || industry || committed)
  const clear = () => setQuery({ q: null, firm: null, vertical: null, industry: null, [SCORE_KEY]: null, page: null })

  const download = () => {
    if (!rows || !stats) return
    const col = COLUMNS.find((c) => c.key === sort.key)
    const ordered = col?.sort ? sortRows(rows, col.sort, sort.dir) : rows
    const parts = [vertical, firm, industry?.toLowerCase().replace(/[^a-z0-9]+/g, "-"), committed ? `score-${committed[0]}-${committed[1]}` : null, query.q ? query.q.toLowerCase().replace(/[^a-z0-9]+/g, "-") : null].filter(Boolean)
    downloadText(`ai-transformation-index${parts.length ? `-${parts.join("-")}` : ""}-${stats.asOf}.csv`, toCsv(CSV_COLUMNS, ordered.map(csvRow)))
    toast(`Saved ${plural(rows.length, "row", "rows")} as CSV`, { description: "Built in your browser from the data on this page." })
  }

  return (
    <Section id="explorer" title="Data explorer" lede="Filter the index, check the preview, then download the matching rows. Scores are Ciridae's; the file is built in your browser." className="border-t-0">
      <FilterBar
        search={{ value: query.q ?? "", onChange: (q) => setQuery({ q, page: null }), placeholder: "Search companies or firms", label: "Search companies or firms" }}
        selects={[
          { key: "firm", all: "All firms", value: firm, options: firms, onChange: (v) => setQuery({ firm: v, page: null }) },
          { key: "vertical", all: "All sectors", value: vertical, options: sectors, onChange: (v) => setQuery({ vertical: v, industry: null, page: null }) },
          { key: "industry", all: "All industries", value: industry, options: industries, onChange: (v) => setQuery({ industry: v, page: null }) },
        ]}
        onClear={anyFilter ? clear : undefined}
      />
      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <div className="flex min-w-0 flex-1 items-center gap-4 sm:max-w-[520px]">
          <span className="shrink-0 text-sm text-muted-foreground">AI score</span>
          <Slider
            value={draft}
            min={0}
            max={100}
            step={5}
            minStepsBetweenValues={1}
            onValueChange={(v) => Array.isArray(v) && setDraft([v[0], v[1]])}
            onValueCommitted={(v) => Array.isArray(v) && setQuery({ [SCORE_KEY]: v[0] === 0 && v[1] === 100 ? null : `${v[0]}-${v[1]}`, page: null })}
            aria-label="AI score range"
            data-testid="score-range"
            className="min-w-0 flex-1"
          />
          <span className="w-[92px] shrink-0 text-right text-sm text-white tabular-nums" data-testid="score-range-text">
            {ranged ? `${draft[0]} to ${draft[1]}` : "Any score"}
          </span>
        </div>
        <Button variant="outline" onClick={download} disabled={!rows || rows.length === 0} data-testid="download-csv" className="h-10 shrink-0 gap-2 self-start rounded-full border-[var(--line)] px-4 text-sm font-normal text-white sm:self-auto">
          <DownloadIcon className="size-4" />
          Download CSV
        </Button>
      </div>
      <p className="mt-8 mb-2 text-sm text-muted-foreground tabular-nums" aria-live="polite" data-testid="explorer-count">
        {rows && stats ? (
          <>
            <span className="text-white">{plural(rows.length, "row", "rows")}</span> {anyFilter ? `of ${int(stats.companies)} match` : "in the index"}. Showing {rows.length > PREVIEW ? `${PREVIEW} at a time` : "all of them"}; the CSV has {rows.length === 1 ? "the row" : `all ${int(rows.length)}`} with {CSV_COLUMNS.length} columns.
          </>
        ) : (
          "Loading companies"
        )}
      </p>
      <DataTable
        rows={rows}
        columns={COLUMNS}
        rowKey={(c) => c.slug}
        caption="Preview of the matching companies"
        noun={["row", "rows"]}
        pageSize={PREVIEW}
        sort={sort}
        onSortChange={(next) => setQuery({ sort: sortValue(next, DEFAULT_SORT), page: null })}
        page={readPage(query)}
        onPageChange={(page) => setQuery({ page: page > 1 ? page : null })}
        rowHref={(c) => href.company(c.slug)}
        empty={{
          title: "No rows match these filters",
          hint: "Widen the score range, shorten the search, or clear a filter.",
          action: (
            <Button variant="outline" onClick={clear} className="h-9 rounded-full border-[var(--line)] px-4 text-sm font-normal">
              Clear all filters
            </Button>
          ),
        }}
      />
      <SourceNote href={SOURCE.companies} className="mt-8">
        Durability, opportunity and AI scores are Ciridae's published opinions. Comp returns in the file are the average move of a company's public comparables, in percent. The source table is on
      </SourceNote>
    </Section>
  )
}

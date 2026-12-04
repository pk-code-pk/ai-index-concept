import { useMemo, useRef } from "react"
import { DataTable, FilterBar, PageHeader, SiteShell, SourceNote, StatRow, f1, int, plural, signed, usdB, useQueryState, type Column } from "@/components/site"
import { TABLE_EDGE } from "@/components/site/companies/columns"
import { SortSelect, type SortChoice } from "@/components/site/companies/SortSelect"
import { foldText, searchIndex, textRank, useMedia, useSearchText } from "@/components/site/companies/text"
import { shortPlace } from "@/components/site/firms/firm-data"
import { Fingerprint, FingerprintLegend, fingerprintPath } from "@/components/site/firms/Fingerprint"
import { useFlipRows } from "@/components/site/firms/useFlipRows"
import { Button } from "@/components/ui/button"
import { href, type RouteOf } from "@/lib/route"
import { SOURCE, companiesOfFirm, medianOf, rankOf, useSiteData, type SiteFirm } from "@/lib/site-data"
import { readSort, sortValue, type SortState } from "@/lib/site-query"

type FirmRow = SiteFirm & { rank: number | null; place: string | null }

const DEFAULT_SORT: SortState = { key: "score", dir: "desc" }
const SORT_KEYS = ["name", "aum", "n", "score", "d", "o", "gap"]
const SORT_CHOICES: SortChoice[] = [
  { key: "score", dir: "desc", label: "Average AI score, high to low" },
  { key: "score", dir: "asc", label: "Average AI score, low to high" },
  { key: "n", dir: "desc", label: "Portfolio, largest first" },
  { key: "aum", dir: "desc", label: "Assets, largest first" },
  { key: "d", dir: "desc", label: "Durability, high to low" },
  { key: "o", dir: "desc", label: "Opportunity, high to low" },
  { key: "gap", dir: "desc", label: "Margin of safety, widest first" },
  { key: "name", dir: "asc", label: "Name, A to Z" },
]
const PHONE_METRICS = ["aum", "n", "score", "d", "o", "gap"]
const SUB = "inline-block max-w-full truncate align-top text-[13px] font-normal text-muted-foreground"
const EMPTY: FirmRow[] = []

// The firm ranking. One row per firm, all 161 on one page so they can be compared by eye: where the firm ranks by
// the average AI score of its holdings, and a fingerprint of every holding along the score line with the index
// median running through all rows. A change of order moves the rows to their new places (useFlipRows).
export default function Firms({ route }: { route: RouteOf<"firms"> }) {
  const stats = useSiteData("stats")
  const firms = useSiteData("firms")
  const companies = useSiteData("companies")
  const table = useRef<HTMLDivElement>(null)
  const wide = useMedia("(min-width: 768px)")
  const [query, setQuery] = useQueryState(route)
  const sort = readSort(query, SORT_KEYS, DEFAULT_SORT)
  const [text, setText] = useSearchText(query.q, (q) => setQuery({ q, page: null }))

  const all = useMemo<FirmRow[]>(() => {
    if (!firms) return EMPTY
    const averages = firms.all.map((f) => f.avgScore)
    return firms.all.map((f) => ({ ...f, rank: f.avgScore === null ? null : rankOf(f.avgScore, averages), place: shortPlace(f.hq) }))
  }, [firms])
  // one path per firm, built once: a tick for every scored holding
  const prints = useMemo(() => {
    const out = new Map<string, string>()
    if (companies && firms) for (const f of firms.all) out.set(f.slug, fingerprintPath(companiesOfFirm(companies, f.slug).flatMap((c) => (c.score === null ? [] : [c.score]))))
    return out
  }, [companies, firms])
  const median = stats?.medScore ?? null
  const typical = useMemo(() => medianOf(all.map((f) => f.avgScore)), [all])

  const rows = useMemo(() => {
    if (!firms) return null
    const needle = foldText(query.q ?? "").trim()
    if (!needle) return all
    const hay = searchIndex(all, (f) => [f.name, f.hq])
    return all.filter((f) => hay(f).includes(needle))
  }, [firms, all, query.q])

  const columns = useMemo<Column<FirmRow>[]>(() => {
    const metric = PHONE_METRICS.includes(sort.key) ? sort.key : "score"
    // below 768px a row is rank, firm with its fingerprint under the name, and the one figure being sorted on
    const figure = (key: string, wide: string) => `${wide} md:px-2! ${metric === key ? "max-md:pr-0!" : "hidden md:table-cell"}`
    const reference = { value: median ?? 0, label: "Index median" }
    const print = (f: FirmRow) => (f.avgScore === null || median === null ? null : <Fingerprint name={f.name} path={prints.get(f.slug) ?? ""} count={f.scored} avg={f.avgScore} min={f.min} max={f.max} reference={reference} />)
    return [
      { key: "rank", header: "Rank", className: "w-9 min-w-9 pr-0! text-[13px] text-muted-foreground tabular-nums md:w-[52px] md:min-w-[52px]", cell: (f) => f.rank ?? "" },
      {
        key: "name",
        header: "Firm",
        primary: true,
        sort: textRank(all, "name", (f) => f.name),
        cell: (f) => (
          <>
            <span title={f.name}>{f.name}</span>
            <br className="max-md:hidden" />
            <span className={`${SUB} max-md:hidden`}>{f.place ?? "Headquarters not listed"}</span>
            {!wide && <span className="mt-2 mb-0.5 block h-4">{print(f)}</span>}
          </>
        ),
      },
      { key: "aum", header: "Assets", align: "right", sort: (f) => f.aum, className: figure("aum", "md:w-[84px] md:min-w-[84px] md:max-lg:hidden"), cell: (f) => (f.aum === null ? "" : usdB(f.aum)) },
      { key: "n", header: "Companies", align: "right", sort: (f) => f.n, className: figure("n", "md:w-[104px] md:min-w-[104px]"), cell: (f) => int(f.n) },
      { key: "score", header: "AI score", align: "right", sort: (f) => f.avgScore, className: figure("score", "md:w-[86px] md:min-w-[86px]"), cell: (f) => (f.avgScore === null ? "" : <span className="font-medium text-white">{f1(f.avgScore)}</span>) },
      {
        key: "print",
        header: "Holdings by AI score, 0 to 100",
        className: "relative hidden md:table-cell w-[240px] min-w-[240px] lg:w-[300px] lg:min-w-[300px] p-0! md:max-lg:pr-0",
        cell: (f) => (wide ? <span className="absolute inset-x-3 inset-y-0 block md:max-lg:right-0">{print(f)}</span> : ""),
      },
      { key: "d", header: "Durability", align: "right", sort: (f) => f.avgD, className: figure("d", "md:w-[96px] md:min-w-[96px] md:max-lg:hidden"), cell: (f) => (f.avgD === null ? "" : f1(f.avgD)) },
      { key: "o", header: "Opportunity", align: "right", sort: (f) => f.avgO, className: `${figure("o", "md:w-[108px] md:min-w-[108px] md:max-lg:hidden")} lg:max-xl:pr-0!`, cell: (f) => (f.avgO === null ? "" : f1(f.avgO)) },
      { key: "gap", header: "Margin", align: "right", sort: (f) => f.gap, className: `${figure("gap", "md:w-[76px] md:min-w-[76px] md:max-xl:hidden")} xl:pr-0!`, cell: (f) => (f.gap === null ? "" : signed(f.gap)) },
    ]
  }, [all, sort.key, median, prints, wide])
  useFlipRows(table, `${sort.key} ${sort.dir} ${query.q ?? ""} ${rows?.length ?? 0}`)

  const shown = rows?.length ?? null
  const setSort = (next: SortState) => setQuery({ sort: sortValue(next, DEFAULT_SORT), page: null })

  return (
    <SiteShell current="firms" title="PE firms" source={SOURCE.firms}>
      <PageHeader
        title="PE firms"
        lede="The investment firms behind the index, ranked by the average AI score of the companies they hold. Each row carries a fingerprint of the portfolio: every holding on the score line, read against the index median."
        asOf={stats?.asOf ?? null}
      />
      <StatRow
        items={[
          { label: "Firms", value: stats?.firms ?? null, testId: "stat-firms" },
          { label: "Holdings", value: stats?.links ?? null, note: "a co-investment counts once per firm" },
          { label: "Companies with co-sponsors", value: stats?.multiFirm ?? null, note: stats ? `of ${int(stats.companies)} in the index` : undefined },
          { label: "Median firm average", value: firms ? (typical ?? "n/a") : null, digits: 1, note: stats ? `index median ${stats.medScore} across companies` : undefined },
        ]}
      />
      <div className="mt-8 flex flex-col gap-4 sm:mt-10 lg:flex-row lg:items-center lg:justify-between">
        <FilterBar className="lg:w-[340px]" search={{ value: text, onChange: setText, placeholder: "Search firm or city", label: "Search by firm or city" }} onClear={undefined} />
        {median !== null && <FingerprintLegend reference={{ value: median, label: "Index median" }} />}
      </div>
      <div className="flex items-center justify-between gap-3 pt-4 md:hidden">
        <p className="text-[13px] text-muted-foreground tabular-nums" data-testid="result-count">
          {shown === null ? "Loading firms" : plural(shown, "firm", "firms")}
        </p>
        <SortSelect sort={sort} choices={SORT_CHOICES} onChange={setSort} />
      </div>
      <div ref={table}>
      <DataTable
        rows={rows}
        columns={columns}
        rowKey={(f) => f.slug}
        caption="Firms in the AI Transformation Index"
        noun={["firm", "firms"]}
        sort={sort}
        onSortChange={setSort}
        page={1}
        onPageChange={() => {}}
        pageSize={200}
        rowHref={(f) => href.firm(f.slug)}
        className={`mt-3 data-[testid=table-empty]:mt-6 md:mt-4 [&_:where(tr[data-testid=table-row])]:bg-black ${TABLE_EDGE}`}
        empty={{
          title: "No firms match this search",
          hint: "Search covers firm names and headquarters cities.",
          action: (
            <Button variant="outline" onClick={() => setQuery({ q: null, page: null })} data-testid="empty-clear" className="h-10 rounded-full border-[var(--line)] px-4 text-sm font-normal">
              Clear the search
            </Button>
          ),
        }}
      />
      </div>
      <div className="mt-8 max-w-[76ch] space-y-2">
        <p className="text-[13px] leading-relaxed text-muted-foreground">
          Rank is by average AI score and stays the same however the table is sorted. Margin is the margin of safety: average durability minus average opportunity. Averages are Ciridae's published firm figures; a company held by several firms counts in each. Small portfolios move a long way on one company, so read the company count next to any rank.
        </p>
        <SourceNote href={SOURCE.firms} />
      </div>
    </SiteShell>
  )
}

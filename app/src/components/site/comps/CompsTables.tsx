import { useMemo } from "react"
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react"
import { DataTable, f1, int, plural, signedPct, sortRows, usdB, type Column } from "@/components/site"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { PublicCompany, PublicData } from "@/lib/public-data"
import { longDate } from "@/lib/public-data"
import { href } from "@/lib/route"
import type { CompVertical, PublicComp, PublicCompsData } from "@/lib/site-data"
import { matchesText, type SortState } from "@/lib/site-query"
import { cn } from "@/lib/utils"

const NA = <span className="text-muted-foreground">n/a</span>
const STRIP_REACH = 60 // percent of return that fills half the strip

/**
 * One company's return on a tiny shared scale: a bar from the centre mark, right for a gain and left for a loss,
 * full at 60% either way. The figure beside it carries the exact value.
 */
export function ReturnStrip({ value }: { value: number | null }) {
  if (value === null) return <span className="inline-block h-3 w-14 sm:w-16" aria-hidden="true" />
  const share = Math.min(1, Math.abs(value) / STRIP_REACH) * 50
  return (
    <span className="relative inline-block h-3 w-14 align-middle sm:w-16" aria-hidden="true">
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
      <span className="absolute top-1/2 h-[5px] -translate-y-1/2 rounded-[1.5px] bg-white/80" style={value >= 0 ? { left: "50%", width: `${share}%` } : { right: "50%", width: `${share}%` }} />
      <span className="absolute top-0 left-1/2 h-full w-px bg-white/40" />
    </span>
  )
}

function Return({ value, strip }: { value: number | null; strip?: boolean }) {
  return (
    <span className="inline-flex items-center justify-end gap-2.5">
      {strip && <ReturnStrip value={value} />}
      <span className="min-w-[3.4rem] text-right">{value === null ? NA : signedPct(value)}</span>
    </span>
  )
}

// ---------- the 27 sectors ----------
const SECTOR_SORT: SortState = { key: "name", dir: "asc" }
const listings = (v: CompVertical) => new Set(v.segments.flatMap((s) => s.comps.map((c) => c.ticker))).size
const SECTOR_COLUMNS: Column<CompVertical>[] = [
  { key: "name", header: "Sector", primary: true, sort: (v) => v.name, cell: (v) => v.name },
  { key: "n", header: "Index companies", align: "right", sort: (v) => v.n, cell: (v) => int(v.n), hideBelow: "sm" },
  { key: "groups", header: "Industries", align: "right", sort: (v) => v.segments.length, cell: (v) => v.segments.length, hideBelow: "md" },
  { key: "listed", header: "Listed comps", align: "right", sort: (v) => listings(v), cell: (v) => listings(v) },
  { key: "d", header: "Avg durability", align: "right", sort: (v) => v.avgD, cell: (v) => (v.avgD === null ? NA : f1(v.avgD)), hideBelow: "lg" },
  { key: "o", header: "Avg opportunity", align: "right", sort: (v) => v.avgO, cell: (v) => (v.avgO === null ? NA : f1(v.avgO)), hideBelow: "lg" },
  { key: "move", header: "Avg 6 mo move", align: "right", sort: (v) => v.move6m, cell: (v) => <Return value={v.move6m} strip /> },
]
export const SECTOR_SORT_KEYS = SECTOR_COLUMNS.map((c) => c.key)

export function SectorsTable({ comps, sort, onSort }: { comps: PublicCompsData | null; sort: SortState; onSort: (s: SortState) => void }) {
  return (
    <DataTable
      rows={comps?.verticals ?? null}
      columns={SECTOR_COLUMNS}
      rowKey={(v) => v.slug}
      caption="Public comparables by sector"
      noun={["sector", "sectors"]}
      sort={sort}
      onSortChange={onSort}
      page={1}
      onPageChange={() => {}}
      rowHref={(v) => href.publicComps({ vertical: v.slug })}
    />
  )
}
export { SECTOR_SORT }

// ---------- a search across every sector ----------
type Found = { comp: PublicComp; where: { slug: string; name: string; industry: string }[] }
export function SearchResults({ comps, q }: { comps: PublicCompsData; q: string }) {
  const rows = useMemo(() => {
    const m = new Map<string, Found>()
    for (const v of comps.verticals)
      for (const s of v.segments)
        for (const c of s.comps) {
          if (!matchesText(q, c.name, c.ticker)) continue
          const hit = m.get(c.ticker)
          const place = { slug: v.slug, name: v.name, industry: s.industry }
          if (hit) hit.where.push(place)
          else m.set(c.ticker, { comp: c, where: [place] })
        }
    return [...m.values()].sort((a, b) => (b.comp.mcapB ?? 0) - (a.comp.mcapB ?? 0))
  }, [comps, q])
  const columns: Column<Found>[] = [
    { key: "name", header: "Company", primary: true, cell: (r) => r.comp.name },
    { key: "ticker", header: "Ticker", cell: (r) => r.comp.ticker, hideBelow: "sm" },
    { key: "where", header: "Comparable for", cell: (r) => `${r.where[0].name}${r.where.length > 1 ? ` and ${r.where.length - 1} more` : ""}`, hideBelow: "md", className: "max-w-[260px] truncate" },
    { key: "mcap", header: "Market cap", align: "right", cell: (r) => (r.comp.mcapB === null ? NA : usdB(r.comp.mcapB)), hideBelow: "sm" },
    { key: "ret", header: "6 mo return", align: "right", cell: (r) => <Return value={r.comp.ret6m} strip /> },
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowKey={(r) => r.comp.ticker}
      caption={`Listed companies matching ${q}`}
      noun={["listed company", "listed companies"]}
      sort={null}
      onSortChange={() => {}}
      page={1}
      onPageChange={() => {}}
      pageSize={100}
      rowHref={(r) => href.publicComps({ vertical: r.where[0].slug, q: r.comp.ticker })}
      empty={{ title: "No listed company matches", hint: "Search by company name or ticker, or clear the search." }}
    />
  )
}

// ---------- one sector, grouped by industry ----------
type Col = { key: string; header: string; sort: (c: PublicComp) => number | string | null; cell: (c: PublicComp) => React.ReactNode; right?: boolean; hide?: string; firstDir?: "asc" | "desc"; className?: string }
export const COMP_SORT: SortState = { key: "mcap", dir: "desc" }
const num = (x: number | null, digits = 1) => (x === null ? NA : x.toFixed(digits))

function compColumns(ours: PublicData | null): Col[] {
  return [
    {
      key: "name",
      header: "Company",
      sort: (c) => c.name,
      className: "w-full max-w-0",
      cell: (c) => {
        const mine = ours?.byTicker.get(c.ticker.toUpperCase())
        return (
          <span className="block min-w-0">
            <span className="block truncate font-medium text-white">{c.name}</span>
            <span className="mt-0.5 block truncate text-[13px] text-muted-foreground md:hidden">
              {c.ticker}
              {c.exchange ? `, ${c.exchange}` : ""}
            </span>
            {mine && (
              <a href={href.publicCompany(mine.ticker)} data-testid={`ours-${mine.ticker}`} className="mt-1 inline-flex items-center gap-1.5 rounded-sm text-[13px] text-[#c9cfda] underline decoration-white/25 underline-offset-4 outline-none hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
                <span aria-hidden="true" className="size-2.5 rounded-full border-[1.5px] border-brand" />
                Our 10-K estimate: {f1(mine.score)}
              </a>
            )}
          </span>
        )
      },
    },
    { key: "ticker", header: "Ticker", sort: (c) => c.ticker, cell: (c) => c.ticker, hide: "hidden md:table-cell" },
    { key: "exchange", header: "Exchange", sort: (c) => c.exchange, cell: (c) => c.exchange ?? NA, hide: "hidden lg:table-cell" },
    { key: "mcap", header: "Market cap", sort: (c) => c.mcapB, cell: (c) => (c.mcapB === null ? NA : usdB(c.mcapB)), right: true, hide: "hidden sm:table-cell" },
    { key: "pe", header: "P/E", sort: (c) => c.pe, cell: (c) => num(c.pe), right: true, hide: "hidden md:table-cell" },
    { key: "ev", header: "EV/EBITDA", sort: (c) => c.evEbitda, cell: (c) => num(c.evEbitda), right: true, hide: "hidden md:table-cell" },
    { key: "ret", header: "6 mo return", sort: (c) => c.ret6m, cell: (c) => <Return value={c.ret6m} strip />, right: true },
    { key: "cowork", header: "Since Cowork", sort: (c) => c.retCowork, cell: (c) => <Return value={c.retCowork} />, right: true, hide: "hidden lg:table-cell" },
  ]
}
export const COMP_SORT_KEYS = ["name", "ticker", "exchange", "mcap", "pe", "ev", "ret", "cowork"]

type GroupedProps = { vertical: CompVertical; industry: string | undefined; q: string | undefined; sort: SortState; onSort: (s: SortState) => void; ours: PublicData | null; onClear: () => void }

/** A sector's listed comparables: one table, a labelled group of rows per industry, one sort applied inside every group. */
export function GroupedComps({ vertical, industry, q, sort, onSort, ours, onClear }: GroupedProps) {
  const columns = useMemo(() => compColumns(ours), [ours])
  const groups = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key) ?? columns[3]
    return vertical.segments
      .filter((s) => !industry || s.industry === industry)
      .map((s) => ({ segment: s, rows: sortRows(s.comps.filter((c) => matchesText(q, c.name, c.ticker)), col.sort, sort.dir) }))
      .filter((g) => (q ? g.rows.length > 0 : true))
  }, [vertical, industry, q, sort, columns])
  const total = groups.reduce((n, g) => n + g.rows.length, 0)

  if (groups.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--hairline)] px-6 py-16 text-center" role="status" data-testid="comps-empty">
        <p className="text-[17px] font-medium text-white">No listed company matches in {vertical.name}</p>
        <p className="mx-auto mt-2 max-w-[44ch] text-sm leading-relaxed text-muted-foreground">Search by company name or ticker, or clear the search to see every industry.</p>
        <button type="button" onClick={onClear} className="press mt-6 h-9 rounded-full border border-[var(--line)] px-4 text-sm text-white outline-none hover:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-ring">
          Clear the search
        </button>
      </div>
    )
  }

  return (
    <div data-testid="grouped-comps">
      <Table className="text-[15px]">
        <TableCaption className="sr-only">Listed comparables for {vertical.name}, by industry</TableCaption>
        <TableHeader className="[&_tr]:border-[var(--line)]">
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => {
              const on = sort.key === c.key
              return (
                <TableHead key={c.key} scope="col" aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("h-11 px-3 text-[13px] font-normal text-muted-foreground first:pl-0 last:pr-0", c.right && "text-right", c.hide)}>
                  <button type="button" onClick={() => onSort({ key: c.key, dir: on ? (sort.dir === "asc" ? "desc" : "asc") : c.right ? "desc" : "asc" })} data-testid={`sort-${c.key}`} className={cn("press-sm -mx-1.5 inline-flex h-8 items-center gap-1 rounded-md px-1.5 whitespace-nowrap outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring", c.right && "flex-row-reverse", on && "text-white")}>
                    {c.header}
                    {on ? sort.dir === "asc" ? <ArrowUpIcon className="size-3.5" /> : <ArrowDownIcon className="size-3.5" /> : <ChevronsUpDownIcon className="size-3.5 opacity-50" />}
                  </button>
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        {groups.map(({ segment, rows }) => (
          <TableBody key={segment.industry} data-testid="comp-group" className="[&_tr:last-child]:border-b">
            <TableRow className="border-[var(--hairline)] hover:bg-transparent">
              <th scope="rowgroup" colSpan={columns.length} className="px-0 pt-8 pb-3 text-left font-normal">
                <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <span className="text-[15px] font-medium text-white">{segment.industry}</span>
                  <span className="text-[13px] text-muted-foreground tabular-nums">
                    {plural(segment.n, "index company", "index companies")}
                    {segment.avgD !== null && segment.avgO !== null ? `, average durability ${f1(segment.avgD)}, opportunity ${f1(segment.avgO)}` : ""}
                  </span>
                </span>
              </th>
            </TableRow>
            {rows.length === 0 ? (
              <TableRow className="border-[var(--hairline)] hover:bg-transparent">
                <TableCell colSpan={columns.length} className="h-[52px] px-0 text-muted-foreground">
                  No listed comparable is matched to this industry.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((c) => (
                <TableRow key={c.ticker} data-testid="comp-row" className="border-[var(--hairline)] hover:bg-white/[0.03]">
                  {columns.map((col) => (
                    <TableCell key={col.key} className={cn("h-[52px] px-3 py-2.5 text-[#c9cfda] first:pl-0 last:pr-0", col.right && "text-right tabular-nums", col.hide, col.className)}>
                      {col.cell(c)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        ))}
      </Table>
      <p className="mt-5 text-[13px] text-muted-foreground tabular-nums" aria-live="polite" data-testid="comps-count">
        {plural(total, "listing", "listings")} in {plural(groups.length, "industry", "industries")}
      </p>
    </div>
  )
}

// ---------- this app's own twelve ----------
const OUR_COLUMNS: Column<PublicCompany>[] = [
  { key: "name", header: "Company", primary: true, cell: (c) => c.display },
  { key: "ticker", header: "Ticker", cell: (c) => c.ticker, hideBelow: "sm" },
  { key: "line", header: "Business", cell: (c) => c.vertical, hideBelow: "md" },
  { key: "filed", header: "10-K filed", cell: (c) => longDate(c.filing.filed), hideBelow: "lg" },
  { key: "d", header: "Durability", align: "right", cell: (c) => f1(c.durability), hideBelow: "sm" },
  { key: "o", header: "Opportunity", align: "right", cell: (c) => f1(c.opportunity), hideBelow: "sm" },
  { key: "score", header: "AI score, estimated", align: "right", cell: (c) => <span className="font-medium text-white">{f1(c.score)}</span> },
]

export function OurEstimates({ ours }: { ours: PublicData | null }) {
  const rows = useMemo(() => (ours ? [...ours.list].sort((a, b) => b.score - a.score) : null), [ours])
  return (
    <DataTable
      rows={rows}
      columns={OUR_COLUMNS}
      rowKey={(c) => c.ticker}
      caption="Public companies scored by this app from their 10-K filings"
      noun={["company, AI-estimated from the 10-K", "companies, AI-estimated from the 10-K"]}
      sort={null}
      onSortChange={() => {}}
      page={1}
      onPageChange={() => {}}
      rowHref={(c) => href.publicCompany(c.ticker)}
    />
  )
}

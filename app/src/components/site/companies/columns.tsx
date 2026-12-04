import { scoreText, sortRows, type Column } from "@/components/site"
import { QuadLabel, QUAD_SLUG } from "@/components/site/companies/quad"
import type { SortChoice } from "@/components/site/companies/SortSelect"
import { textRank } from "@/components/site/companies/text"
import { QUADRANTS, SOURCE, type SiteCompany } from "@/lib/site-data"
import { toCsv, type SortState } from "@/lib/site-query"

// Column set shared by the company explorer and the portfolio table on a firm page.

export const COMPANY_SORT_KEYS = ["name", "firm", "vertical", "industry", "co", "d", "o", "score", "quad"] as const
export const DEFAULT_COMPANY_SORT: SortState = { key: "score", dir: "desc" }
export const COMPANY_SORT_CHOICES: SortChoice[] = [
  { key: "score", dir: "desc", label: "AI score, high to low" },
  { key: "score", dir: "asc", label: "AI score, low to high" },
  { key: "d", dir: "desc", label: "Durability, high to low" },
  { key: "d", dir: "asc", label: "Durability, low to high" },
  { key: "o", dir: "desc", label: "Opportunity, high to low" },
  { key: "o", dir: "asc", label: "Opportunity, low to high" },
  { key: "name", dir: "asc", label: "Name, A to Z" },
]

const WIDE = "hidden md:table-cell"
/**
 * For DataTable's className. A sortable header button hangs 6px outside its cell, so a right-aligned last column
 * makes the table 6px wider than its scroll container and the whole table can be dragged sideways. This gives
 * the container those 6px, so the header still ends flush with the page edge and nothing scrolls.
 */
export const TABLE_EDGE = "[&_[data-slot=table-container]]:w-[calc(100%+0.375rem)] [&_[data-slot=table-container]]:pr-1.5"
// Fixed widths, so columns hold still when the page, the sort or a filter changes. The name column takes the rest.
const W = {
  firm: "w-[190px] min-w-[190px] max-w-[190px]",
  vertical: "w-[172px] min-w-[172px] max-w-[172px]",
  industry: "w-[190px] min-w-[190px] max-w-[190px]",
  d: "md:w-[96px] md:min-w-[96px] md:px-2!",
  o: "md:w-[108px] md:min-w-[108px] md:px-2!",
  // the last column in view ends flush with the page edge: AI score until the quadrant column appears at 1280px
  score: "md:w-[78px] md:min-w-[78px] md:pl-2! pr-0! xl:w-[86px] xl:min-w-[86px] xl:pr-2!",
  quad: "w-[112px] min-w-[112px]",
}

type Options = {
  /** The array the rows come from (data.all, or a firm's companies): text ranks are worked out once per array. */
  all: readonly SiteCompany[]
  /** Current sort key. Below 768px the last column shows the score being sorted on. */
  sortKey: string
  /** On a firm page: leave out the firm column and list the other sponsors instead. */
  firmSlug?: string
  /** For a table that shares its row with something else: company, sector and the three scores only. */
  compact?: boolean
}

const others = (c: SiteCompany, firmSlug: string) => [c.firm, ...c.co].filter((f) => f.slug !== firmSlug)

export function companyColumns({ all, sortKey, firmSlug, compact }: Options): Column<SiteCompany>[] {
  const metric = sortKey === "d" || sortKey === "o" ? sortKey : "score"
  const phone = (key: "d" | "o" | "score") => `${W[key]} ${metric === key ? "max-md:pr-0!" : WIDE}`
  const second = (c: SiteCompany) => [firmSlug ? null : c.firm.name, c.vertical?.name].filter(Boolean).join(" · ")
  const columns: (Column<SiteCompany> | false)[] = [
    {
      key: "name",
      header: "Company",
      primary: true,
      sort: textRank(all, "name", (c) => c.name),
      cell: (c) => (
        <>
          <span title={c.name}>{c.name}</span>
          {compact && firmSlug && others(c, firmSlug).length > 0 && (
            <span className="ml-1.5 text-[13px] font-normal text-muted-foreground tabular-nums max-md:hidden" title={`Held with ${others(c, firmSlug).map((f) => f.name).join(", ")}`}>
              +{others(c, firmSlug).length}
            </span>
          )}
          {second(c) && (
            <>
              <br className="md:hidden" />
              <span className="text-[13px] font-normal text-muted-foreground md:hidden">{second(c)}</span>
            </>
          )}
        </>
      ),
    },
    !firmSlug && {
      key: "firm",
      header: "Firm",
      sort: textRank(all, "firm", (c) => c.firm.name),
      className: `hidden md:table-cell ${W.firm}`,
      cell: (c) => (
        <span className="flex min-w-0 items-baseline gap-1.5" title={c.co.length ? `${c.firm.name}, with ${c.co.map((f) => f.name).join(", ")}` : c.firm.name}>
          <span className="truncate">{c.firm.name}</span>
          {c.co.length > 0 && <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">+{c.co.length}</span>}
        </span>
      ),
    },
    { key: "vertical", header: "Sector", sort: textRank(all, "vertical", (c) => c.vertical?.name), className: `hidden lg:table-cell truncate ${W.vertical}`, cell: (c) => <span title={c.vertical?.name}>{c.vertical?.name ?? ""}</span> },
    !compact && { key: "industry", header: "Industry", sort: textRank(all, "industry", (c) => c.industry), className: `hidden xl:table-cell truncate ${W.industry}`, cell: (c) => <span title={c.industry ?? undefined}>{c.industry ?? ""}</span> },
    !!firmSlug && !compact && {
      key: "co",
      header: "Held with",
      sort: textRank(all, `co-${firmSlug}`, (c) => others(c, firmSlug)[0]?.name),
      className: `hidden xl:table-cell truncate ${W.industry}`,
      cell: (c) => {
        const names = others(c, firmSlug).map((f) => f.name).join(", ")
        return <span title={names || undefined}>{names}</span>
      },
    },
    { key: "d", header: "Durability", align: "right", sort: (c) => c.d, className: phone("d"), cell: (c) => c.d ?? "" },
    { key: "o", header: "Opportunity", align: "right", sort: (c) => c.o, className: phone("o"), cell: (c) => c.o ?? "" },
    {
      key: "score",
      header: "AI score",
      align: "right",
      sort: (c) => c.score,
      className: compact ? phone("score").replace("xl:w-[86px] xl:min-w-[86px] xl:pr-2!", "") : phone("score"),
      cell: (c) => <span className={c.score === null ? "text-[13px] whitespace-nowrap text-muted-foreground" : "font-medium text-white"}>{scoreText(c.score)}</span>,
    },
    !compact && {
      key: "quad",
      header: "Quadrant",
      sort: (c) => (c.quadrant ? QUADRANTS.indexOf(c.quadrant) : null),
      className: `hidden xl:table-cell pl-6! ${W.quad}`,
      cell: (c) => (c.quadrant ? <QuadLabel quadrant={c.quadrant} /> : ""),
    },
  ]
  return columns.filter((c): c is Column<SiteCompany> => !!c)
}

/** The rows as CSV text, in the order the table shows them. Every column is included, whatever the screen width hides. */
export function companiesCsv(rows: SiteCompany[], columns: Column<SiteCompany>[], sort: SortState): string {
  const col = columns.find((c) => c.key === sort.key)
  const ordered = col?.sort ? sortRows(rows, col.sort, sort.dir) : rows
  return toCsv(
    ["Company", "Lead firm", "Co-sponsors", "Sector", "Industry", "Headquarters", "Website", "Durability", "Opportunity", "AI score", "Quadrant", "Public comps 6 month return (%)", "Public comps return since January 12 2026 (%)", "Ciridae page"],
    ordered.map((c) => [c.name, c.firm.name, c.co.map((f) => f.name).join("; "), c.vertical?.name, c.industry, c.hq, c.domain, c.d, c.o, c.score, c.quadrant, c.ret6m, c.retCowork, SOURCE.company(c.slug)]),
  )
}

/** A file name that says which slice it holds: companies-eqt-healthcare-star.csv */
export const csvName = (...parts: (string | undefined)[]) =>
  ["companies", ...parts]
    .filter((p): p is string => !!p)
    .map((p) => p.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))
    .filter(Boolean)
    .join("-") + ".csv"

export { QUAD_SLUG }

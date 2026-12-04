import { useEffect, useMemo, useRef, type MouseEvent, type ReactNode } from "react"
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDownIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PAGE_SIZE, pageCount, type SortState } from "@/lib/site-query"
import { cn } from "@/lib/utils"

export type Column<T> = {
  /** Also the sort key written to the URL: letters and digits only. */
  key: string
  header: string
  cell: (row: T) => ReactNode
  /** Makes the column sortable. Return null for a missing value: nulls always sort last. */
  sort?: (row: T) => number | string | null
  /** Direction of the first click. Default "desc" for numbers (align right), "asc" otherwise. */
  firstDir?: "asc" | "desc"
  align?: "left" | "right"
  /** Hide the column below a breakpoint so phones never scroll sideways. */
  hideBelow?: "sm" | "md" | "lg"
  /** The name column: takes the spare width, truncates, and holds the row link. Exactly one column. */
  primary?: boolean
  className?: string
}

type Props<T> = {
  /** Already filtered. The table sorts and pages them. */
  rows: T[] | null
  columns: Column<T>[]
  rowKey: (row: T) => string
  /** Screen-reader caption, for example "Companies in the index". */
  caption: string
  /** Singular and plural noun for the count line: ["company", "companies"]. */
  noun: [string, string]
  sort: SortState | null
  onSortChange: (sort: SortState) => void
  /** 1 based. Out of range pages are clamped. */
  page: number
  onPageChange: (page: number) => void
  pageSize?: number
  /** Where a row leads. The primary cell becomes a real link and the whole row is clickable. */
  rowHref?: (row: T) => string
  /** Shown instead of the table when there are no rows. */
  empty?: { title: string; hint?: ReactNode; action?: ReactNode }
  className?: string
}

const HIDE = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" }

/** Sorts a copy of the rows with a column's accessor. Nulls last in both directions, ties keep their order. */
export function sortRows<T>(rows: T[], accessor: (row: T) => number | string | null, dir: "asc" | "desc"): T[] {
  const sign = dir === "asc" ? 1 : -1
  return rows
    .map((row, i) => ({ row, i, v: accessor(row) }))
    .sort((a, b) => {
      if (a.v === null || b.v === null) return a.v === b.v ? a.i - b.i : a.v === null ? 1 : -1
      const c = typeof a.v === "number" && typeof b.v === "number" ? a.v - b.v : String(a.v).localeCompare(String(b.v), "en", { sensitivity: "base", numeric: true })
      return c * sign || a.i - b.i
    })
    .map((x) => x.row)
}

/**
 * Sortable, paged table (50 rows a page). It holds no state: sort and page come from the route query, so a link
 * restores the exact view. Headers are buttons with aria-sort, the count line is a live region, the primary cell is
 * a real link (keyboard, middle click) and the rest of the row follows it on click. Pass rows={null} while loading.
 */
export function DataTable<T>({ rows, columns, rowKey, caption, noun, sort, onSortChange, page, onPageChange, pageSize = PAGE_SIZE, rowHref, empty, className }: Props<T>) {
  const top = useRef<HTMLDivElement>(null)
  const sorted = useMemo(() => {
    if (!rows) return null
    const col = sort && columns.find((c) => c.key === sort.key)
    return col?.sort ? sortRows(rows, col.sort, sort!.dir) : rows
  }, [rows, columns, sort])
  const total = sorted?.length ?? 0
  const pages = pageCount(total, pageSize)
  const current = Math.min(Math.max(1, page), pages)
  const start = (current - 1) * pageSize
  const visible = sorted?.slice(start, start + pageSize) ?? null

  // a link that points past the last page is corrected once the rows are known
  useEffect(() => {
    if (sorted && page !== current) onPageChange(current)
  }, [sorted, page, current, onPageChange])

  const go = (next: number) => {
    onPageChange(next)
    const el = top.current
    if (el && el.getBoundingClientRect().top < 64) el.scrollIntoView({ block: "start" })
  }

  const openRow = (e: MouseEvent<HTMLTableRowElement>, row: T) => {
    if (!rowHref || e.defaultPrevented || e.button !== 0) return
    if ((e.target as HTMLElement).closest("a,button,input,select,[role=button]")) return
    if (getSelection()?.toString()) return // the visitor is selecting text, not opening the row
    const to = rowHref(row)
    if (e.metaKey || e.ctrlKey) window.open(to, "_blank", "noopener")
    else location.hash = to
  }

  if (sorted && total === 0) {
    return (
      <div className={cn("rounded-xl border border-[var(--hairline)] px-6 py-16 text-center", className)} data-testid="table-empty" role="status">
        <p className="text-[17px] font-medium text-white">{empty?.title ?? `No ${noun[1]} match`}</p>
        {empty?.hint && <p className="mx-auto mt-2 max-w-[44ch] text-sm leading-relaxed text-muted-foreground">{empty.hint}</p>}
        {empty?.action && <div className="mt-6 flex justify-center">{empty.action}</div>}
      </div>
    )
  }

  return (
    <div ref={top} className={cn("scroll-mt-16", className)} data-testid="data-table">
      <Table className="text-[15px]">
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader className="[&_tr]:border-[var(--line)]">
          <TableRow className="hover:bg-transparent">
            {columns.map((c) => {
              const on = sort?.key === c.key
              const right = c.align === "right"
              return (
                <TableHead key={c.key} scope="col" aria-sort={c.sort ? (on ? (sort!.dir === "asc" ? "ascending" : "descending") : "none") : undefined} className={cn("h-11 px-3 text-[13px] font-normal text-muted-foreground first:pl-0 last:pr-0", right && "text-right", c.hideBelow && HIDE[c.hideBelow], c.className)}>
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => onSortChange({ key: c.key, dir: on ? (sort!.dir === "asc" ? "desc" : "asc") : (c.firstDir ?? (right ? "desc" : "asc")) })}
                      data-testid={`sort-${c.key}`}
                      className={cn("press-sm -mx-1.5 inline-flex h-8 items-center gap-1 rounded-md px-1.5 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring", right && "flex-row-reverse", on && "text-white")}
                    >
                      {c.header}
                      {on ? sort!.dir === "asc" ? <ArrowUpIcon className="size-3.5" /> : <ArrowDownIcon className="size-3.5" /> : <ChevronsUpDownIcon className="size-3.5 opacity-50" />}
                    </button>
                  ) : (
                    c.header
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible
            ? visible.map((row) => (
                <TableRow key={rowKey(row)} onClick={(e) => openRow(e, row)} data-testid="table-row" className={cn("group border-[var(--hairline)]", rowHref ? "cursor-pointer hover:bg-white/[0.04]" : "hover:bg-transparent")}>
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn("h-[52px] px-3 py-2 first:pl-0 last:pr-0", c.align === "right" && "text-right tabular-nums", c.primary ? "w-full max-w-0 truncate text-white" : "text-[#c9cfda]", c.hideBelow && HIDE[c.hideBelow], c.className)}>
                      {c.primary && rowHref ? (
                        <a href={rowHref(row)} className="rounded-sm font-medium outline-none group-hover:underline group-hover:decoration-white/40 group-hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
                          {c.cell(row)}
                        </a>
                      ) : (
                        c.cell(row)
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : Array.from({ length: 10 }, (_, i) => (
                <TableRow key={i} className="border-[var(--hairline)] hover:bg-transparent" aria-hidden="true">
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn("h-[52px] px-3 first:pl-0 last:pr-0", c.hideBelow && HIDE[c.hideBelow])}>
                      <Skeleton className={cn("h-4", c.primary ? "w-40" : "w-12", c.align === "right" && "ml-auto")} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
        </TableBody>
      </Table>
      <div className="mt-5 flex items-center justify-between gap-4">
        <p className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite" data-testid="table-count">
          {sorted ? `${(start + 1).toLocaleString("en-US")} to ${Math.min(start + pageSize, total).toLocaleString("en-US")} of ${total.toLocaleString("en-US")} ${total === 1 ? noun[0] : noun[1]}` : `Loading ${noun[1]}`}
        </p>
        {pages > 1 && (
          <Pagination aria-label={`${caption}, pages`} className="mx-0 w-auto">
            <PaginationContent className="gap-1.5">
              <PaginationItem>
                <Button variant="outline" disabled={current <= 1} onClick={() => go(current - 1)} aria-label="Previous page" data-testid="page-prev" className="size-9 rounded-full border-[var(--line)] p-0 text-muted-foreground hover:text-white">
                  <ChevronLeftIcon />
                </Button>
              </PaginationItem>
              <PaginationItem className="px-2 text-[13px] text-muted-foreground tabular-nums" aria-current="page" data-testid="page-current">
                Page {current.toLocaleString("en-US")} of {pages.toLocaleString("en-US")}
              </PaginationItem>
              <PaginationItem>
                <Button variant="outline" disabled={current >= pages} onClick={() => go(current + 1)} aria-label="Next page" data-testid="page-next" className="size-9 rounded-full border-[var(--line)] p-0 text-muted-foreground hover:text-white">
                  <ChevronRightIcon />
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </div>
    </div>
  )
}

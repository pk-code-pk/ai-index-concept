import { cleanQuery, type Query, type SiteRoute } from "@/lib/route"

// Readers and writers for the page state that rides in a site route's query (filters, sort, page).
// Pages never touch location.hash: they read route.query and call setQuery from useQueryState.

export type SortState = { key: string; dir: "asc" | "desc" }
export type QueryPatch = Record<string, string | number | null | undefined>

/** "score" is ascending, "-score" descending. Unknown keys fall back to the page's default sort. */
export function readSort(query: Query, allowed: readonly string[], fallback: SortState): SortState {
  const raw = query.sort
  if (!raw) return fallback
  const desc = raw.startsWith("-")
  const key = desc ? raw.slice(1) : raw
  return allowed.includes(key) ? { key, dir: desc ? "desc" : "asc" } : fallback
}

/** The query value for a sort, or undefined when it is the default (defaults are never written to the URL). */
export function sortValue(sort: SortState, fallback: SortState): string | undefined {
  if (sort.key === fallback.key && sort.dir === fallback.dir) return undefined
  return sort.dir === "desc" ? `-${sort.key}` : sort.key
}

/** Current page, 1 based. Clamp it against the row count with pageCount() before slicing. */
export const readPage = (query: Query): number => Number(query.page ?? 1) || 1

export const PAGE_SIZE = 50
export const pageCount = (rows: number, size = PAGE_SIZE) => Math.max(1, Math.ceil(rows / size))

/** The same route with some query keys changed. null, undefined or "" removes a key. */
export function withQuery<R extends SiteRoute>(route: R, patch: QueryPatch): R {
  return { ...route, query: cleanQuery(route.screen, { ...route.query, ...patch }) } as R
}

/** True when any of the given keys is set, for showing a "Clear" control. */
export const hasAny = (query: Query, keys: readonly string[]) => keys.some((k) => query[k] !== undefined)

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")

/** Case and accent blind "contains" test for free-text filters. An empty needle matches everything. */
export function matchesText(needle: string | undefined, ...haystack: (string | null | undefined)[]): boolean {
  const q = fold(needle ?? "").trim()
  if (!q) return true
  return haystack.some((h) => h != null && fold(h).includes(q))
}

/** Turns rows into CSV text for a browser download. Values are quoted only when they need it. */
export function toCsv(columns: string[], rows: (string | number | null | undefined)[][]): string {
  const cell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [columns, ...rows].map((r) => r.map(cell).join(",")).join("\n")
}

/** Saves text as a file from the browser, with no request to any server. */
export function downloadText(filename: string, text: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

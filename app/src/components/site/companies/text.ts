import { useState, useSyncExternalStore } from "react"

// Two local helpers for the explorer pages.

const clean = (s: string) => s.trim().slice(0, 80).trim()

/**
 * A search box whose text lives in the route query. The query value is trimmed on its way into the URL, so an
 * input bound straight to it drops a trailing space and two words can never be typed. This keeps what was typed
 * locally and only takes the URL's value when it changed from outside (Back, Clear, a pasted link).
 */
export function useSearchText(value: string | undefined, commit: (next: string) => void): [string, (next: string) => void] {
  const url = value ?? ""
  const [text, setText] = useState(url)
  const [seen, setSeen] = useState(url)
  if (url !== seen) {
    setSeen(url)
    if (url !== clean(text)) setText(url)
  }
  return [
    text,
    (next) => {
      setText(next)
      commit(next)
    },
  ]
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true })
/** A to Z, ignoring case and accents, digits in number order. One shared collator: localeCompare with options builds a new one per call. */
export const compareText = (a: string, b: string) => collator.compare(a, b)
const cache = new WeakMap<object, Map<string, Map<unknown, number>>>()

/**
 * Position of each row in A to Z order of a text field, so a table can sort on a number. Comparing 6,000
 * names with localeCompare on every click takes about 400 ms: ranking them once with a collator makes the
 * sort instant. Equal texts share a rank, missing texts get null (the table puts nulls last).
 */
export function textRank<T extends object>(rows: readonly T[], field: string, text: (row: T) => string | null | undefined): (row: T) => number | null {
  let fields = cache.get(rows)
  if (!fields) cache.set(rows, (fields = new Map()))
  let ranks = fields.get(field) as Map<T, number> | undefined
  if (!ranks) {
    ranks = new Map()
    const present = rows.filter((r) => text(r) != null).sort((a, b) => collator.compare(text(a)!, text(b)!))
    let rank = 0
    present.forEach((r, i) => {
      if (i > 0 && collator.compare(text(present[i - 1])!, text(r)!) !== 0) rank = i
      ranks!.set(r, rank)
    })
    fields.set(field, ranks)
  }
  const done = ranks
  return (row) => done.get(row) ?? null
}

/** 1st, 2nd, 3rd, 4th, 11th, 21st. */
export function ordinal(n: number): string {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`
}

/** Lower case, accents removed: the form both sides of a search are compared in. */
export const foldText = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")

const indexes = new WeakMap<object, Map<unknown, string>>()
/** Folded search text per row, built once per array, so a keystroke is one `includes` per row. */
export function searchIndex<T extends object>(rows: readonly T[], text: (row: T) => (string | null | undefined)[]): (row: T) => string {
  let index = indexes.get(rows) as Map<T, string> | undefined
  if (!index) {
    index = new Map(rows.map((r) => [r, foldText(text(r).filter(Boolean).join("\n"))]))
    indexes.set(rows, index)
  }
  const done = index
  return (row) => done.get(row) ?? ""
}

/** True while the viewport matches a media query, for choosing which of two layouts to render at all. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const m = matchMedia(query)
      m.addEventListener("change", notify)
      return () => m.removeEventListener("change", notify)
    },
    () => matchMedia(query).matches,
  )
}

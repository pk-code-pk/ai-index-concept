// Public companies scored from their Form 10-K. To add more, drop a bigger public.json into
// src/data (same shape): verticals, lookup and comparables are all derived from the file.
import { normalize } from "@/lib/index-data"

export type SubCode = "D1" | "D2" | "D3" | "D4" | "D5" | "O1" | "O2" | "O3" | "O4"
export type Evidence = { score: number; rationale: string; quote: string; section: string }
export type Financials = {
  fiscal_year_end: string
  revenue: number | null
  operating_income: number | null
  operating_margin: number | null
  depreciation_amortization: number | null
  ebitda_approx: number | null
  ebitda_margin_approx: number | null
  gross_margin: number | null
  sga_share: number | null
  receivable_days: number | null
  employees: number | null
  employees_source: string | null
  revenue_per_employee: number | null
}
type RawPublic = {
  ticker: string
  name: string
  display_name?: string
  vertical: string
  filing: { form: string; filed: string; period: string; url: string }
  durability: number
  opportunity: number
  score: number
  quadrant: string
  subscores: Record<SubCode, Evidence>
  summary: string
  confidence: string
  confidence_reason: string
  calibrated_against?: string[] // Ciridae-rated private companies the estimate was anchored on
  financials: Financials
}
export type PublicCompany = RawPublic & { display: string; verticalKey: string; key: string }
export type Vertical = { key: string; label: string; count: number }
export type PublicData = { list: PublicCompany[]; byTicker: Map<string, PublicCompany>; verticals: Vertical[]; generated: string; method: string }

const SMALL = new Set(["of", "and", "the", "for", "in", "de", "la"])
const DROP = /^(inc|incorporated|corp|corporation|co|company|ltd|plc|llc|lp|sa|nv)$/i

// "ROLLINS INC" to "Rollins", "ABM INDUSTRIES INC /DE/" to "ABM Industries". A display_name in the file wins.
export function tidyName(raw: string): string {
  let words = raw.replace(/\/[A-Z]{2,3}\/?/g, " ").replace(/,/g, " ").trim().split(/\s+/)
  while (words.length > 1 && DROP.test(words[words.length - 1].replace(/\./g, ""))) words = words.slice(0, -1)
  const shouting = raw === raw.toUpperCase()
  return words
    .map((w, i) => {
      if (!shouting) return w
      const bare = w.replace(/[^A-Za-z]/g, "")
      if (w.includes(".") && bare.length <= 3) return w // initials such as W.W.
      if (bare.length <= 3 && !SMALL.has(bare.toLowerCase())) return w // short all-caps words are usually acronyms: ABM, DXP, USA
      const lower = w.toLowerCase()
      return i > 0 && SMALL.has(lower) ? lower : lower.replace(/(^|[-'.])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
    })
    .join(" ")
}

export const verticalKey = (label: string) => normalize(label).replace(/ /g, "-")

export function buildPublic(file: { generated?: string; method?: string; companies: RawPublic[] }): PublicData {
  const list = file.companies.map((c) => {
    const display = c.display_name ?? tidyName(c.name)
    return { ...c, display, verticalKey: verticalKey(c.vertical), key: normalize(display) }
  })
  const verticals = new Map<string, Vertical>()
  for (const c of list) {
    const v = verticals.get(c.verticalKey)
    if (v) v.count += 1
    else verticals.set(c.verticalKey, { key: c.verticalKey, label: c.vertical, count: 1 })
  }
  return { list, byTicker: new Map(list.map((c) => [c.ticker.toUpperCase(), c])), verticals: [...verticals.values()], generated: file.generated ?? "", method: file.method ?? "" }
}

// Lookup by ticker or name. Ticker matches rank first.
export function searchPublic(pub: PublicData, raw: string, limit = 4): PublicCompany[] {
  const q = normalize(raw)
  if (!q) return []
  const hits: { c: PublicCompany; rank: number }[] = []
  for (const c of pub.list) {
    const t = c.ticker.toLowerCase()
    let rank = -1
    if (t === q) rank = 0
    else if (q.length >= 2 && c.key === q) rank = 1
    else if (q.length >= 2 && c.key.startsWith(q)) rank = 2
    else if (q.length >= 2 && t.startsWith(q)) rank = 3
    else if (q.length >= 2 && c.key.includes(` ${q}`)) rank = 4
    else if (q.length >= 3 && (c.key.includes(q) || normalize(c.name).includes(q))) rank = 5
    if (rank >= 0) hits.push({ c, rank })
  }
  return hits.sort((a, b) => a.rank - b.rank || a.c.key.length - b.c.key.length).slice(0, limit).map((h) => h.c)
}

export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length === 0 ? null : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export type Comparable = {
  company: PublicCompany
  rpeGap: number // their revenue per employee over the visitor's, as a ratio at or above 1
  rpeDiffPct: number // signed difference from the visitor's revenue per employee, in percent
  sizeMultiple: number // their revenue over the visitor's
  closeness: "Close match" | "Similar" | "Loose match"
  sameVertical: boolean
}

// Closest public companies to a private one. Same vertical first; inside a vertical, rank by how close
// revenue per employee is (log ratio), with revenue size (log ratio) as a light second term.
export const SIZE_WEIGHT = 0.1
export function comparables(pub: PublicData, vertical: string, revenue: number, headcount: number, count = 4): Comparable[] {
  if (!(revenue > 0) || !(headcount > 0)) return []
  const rpe = revenue / headcount
  const scored = pub.list
    .filter((c) => (c.financials.revenue_per_employee ?? 0) > 0 && (c.financials.revenue ?? 0) > 0)
    .map((c) => {
      const theirs = c.financials.revenue_per_employee as number
      const logRpe = Math.abs(Math.log(theirs / rpe))
      const logSize = Math.abs(Math.log((c.financials.revenue as number) / revenue))
      const gap = Math.exp(logRpe)
      return {
        company: c,
        rpeGap: gap,
        rpeDiffPct: (theirs / rpe - 1) * 100,
        sizeMultiple: (c.financials.revenue as number) / revenue,
        closeness: (gap <= 1.25 ? "Close match" : gap <= 2 ? "Similar" : "Loose match") as Comparable["closeness"],
        sameVertical: c.verticalKey === vertical,
        distance: logRpe + SIZE_WEIGHT * logSize,
      }
    })
    .sort((a, b) => Number(b.sameVertical) - Number(a.sameVertical) || a.distance - b.distance)
  const same = scored.filter((s) => s.sameVertical)
  // an unknown vertical has no comparables; a thin one (one or two companies) is topped up from the rest
  if (same.length === 0) return []
  return (same.length >= 3 ? same : scored).slice(0, count)
}

const range = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null && Number.isFinite(x))
  return v.length ? { min: Math.min(...v), max: Math.max(...v), median: median(v) as number, n: v.length } : null
}

// What the comparables say as a group. Margin prefers the approximate EBITDA margin, else operating margin.
export function readComparables(comps: Comparable[]) {
  const f = comps.map((c) => c.company.financials)
  return {
    opportunity: range(comps.map((c) => c.company.opportunity)),
    durability: range(comps.map((c) => c.company.durability)),
    operatingMargin: range(f.map((x) => x.operating_margin)),
    margin: range(f.map((x) => x.ebitda_margin_approx ?? x.operating_margin)),
    marginIsEbitda: f.every((x) => x.ebitda_margin_approx !== null),
    rpe: range(f.map((x) => x.revenue_per_employee)),
    receivableDays: range(f.map((x) => x.receivable_days)),
  }
}

export const SECTION_LABEL: Record<string, string> = { Business: "Item 1, Business", "Risk factors": "Item 1A, Risk Factors", "Management discussion": "Item 7, Management's Discussion" }
export const longDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${d}, ${y}`
}

// "X", "X and Y", "X, Y and Z"
export const listNames = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`)

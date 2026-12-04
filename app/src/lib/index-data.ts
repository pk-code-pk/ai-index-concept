import { buildPublic, type PublicData } from "@/lib/public-data"

// The published index, parsed from the saved ai-transformation.fyi companies table.
export type Company = {
  slug: string
  name: string
  firm: string
  d: number | null
  o: number | null
  score: number | null
}
export type Scored = Company & { d: number; o: number; score: number }
export type Quadrant = "Star" | "Fortress" | "Hail Mary" | "Cooked"

export type IndexData = {
  all: Company[]
  scored: Scored[]
  bySlug: Map<string, Company>
  medD: number
  medO: number
  n: number
  hist: number[] // companies per whole-number AI score, 0 to 100
  sorted: number[] // every AI score, lowest first
  cells: { d: number; o: number; score: number; count: number; names: string[] }[] // unique (durability, opportunity) positions, with the published score there and up to three names
  keys: string[] // normalized names, parallel to `all`
  firmKeys: string[]
  pub: PublicData // public companies scored from their 10-Ks
}

type Row = [string, string, string, number | null, number | null, number | null]

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

let cache: Promise<IndexData> | null = null

export function loadIndex(): Promise<IndexData> {
  cache ??= Promise.all([import("@/data/companies.json"), import("@/data/public.json")]).then(([m, p]) => ({
    ...build(m.default as unknown as Row[]),
    pub: buildPublic(p.default as unknown as Parameters<typeof buildPublic>[0]),
  }))
  return cache
}

function build(rows: Row[]): Omit<IndexData, "pub"> {
  const all: Company[] = rows.map(([slug, name, firm, d, o, score]) => ({ slug, name, firm, d, o, score }))
  const scored = all.filter((c): c is Scored => c.score !== null && c.d !== null && c.o !== null)
  const hist = new Array<number>(101).fill(0)
  const cellMap = new Map<string, { d: number; o: number; score: number; count: number; names: string[] }>()
  for (const c of scored) {
    hist[Math.min(100, Math.floor(c.score))] += 1
    const k = `${c.d}|${c.o}`
    const cell = cellMap.get(k)
    if (cell) {
      cell.count += 1
      if (cell.names.length < 3) cell.names.push(c.name)
    } else cellMap.set(k, { d: c.d, o: c.o, score: c.score, count: 1, names: [c.name] })
  }
  const keys = all.map((c) => normalize(c.name))
  return {
    all,
    scored,
    bySlug: new Map(all.map((c) => [c.slug, c])),
    medD: median(scored.map((c) => c.d)),
    medO: median(scored.map((c) => c.o)),
    n: scored.length,
    hist,
    sorted: scored.map((c) => c.score).sort((a, b) => a - b),
    cells: [...cellMap.values()],
    keys,
    firmKeys: all.map((c) => normalize(c.firm)),
  }
}

export function quadrantOf(d: number, o: number, ix: Pick<IndexData, "medD" | "medO">): Quadrant {
  return d >= ix.medD ? (o >= ix.medO ? "Star" : "Fortress") : o >= ix.medO ? "Hail Mary" : "Cooked"
}

// Share of indexed companies scoring strictly lower, counted exactly from the sorted scores.
// A caller that only has the whole-number histogram gets the old estimate (linear inside the bin).
export function percentileOf(score: number, ix: Pick<IndexData, "hist" | "n"> & { sorted?: number[] }): number {
  let below = 0
  if (ix.sorted) {
    // binary search for the first score that is not lower
    let lo = 0
    let hi = ix.sorted.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (ix.sorted[mid] < score) lo = mid + 1
      else hi = mid
    }
    below = lo
  } else {
    const whole = Math.floor(score)
    for (let i = 0; i < whole; i++) below += ix.hist[i]
    below += (ix.hist[whole] || 0) * (score - whole)
  }
  // a whole percent, but never shown as 100 (or 0) unless it is literally every (or no) company
  const pct = Math.round((below / ix.n) * 100)
  return below < ix.n && pct === 100 ? 99 : below > 0 && pct === 0 ? 1 : pct
}

export const QUADRANT_LINE: Record<Quadrant, string> = {
  Star: "Hard to displace, with a lot of AI upside still to take. Speed is the variable that matters.",
  Fortress: "Hard to displace, with less to gain from AI. Pick the few workflows worth compressing.",
  "Hail Mary": "A lot to gain from AI, on a position that AI can also erode. The window to act is narrowing.",
  Cooked: "Exposed to AI, with little upside to offset it. Worth pressure-testing with someone outside the business.",
}

export type Match = { company: Company; exact: boolean }

// Edit distance where swapping two neighboring letters counts as one edit, cut off once it passes `max`.
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev2: number[] = []
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let low = i
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1)
      cur[j] = v
      if (v < low) low = v
    }
    if (low > max) return max + 1
    prev2 = prev
    prev = cur
  }
  return prev[b.length]
}

// How many typos a query of this length may carry: one in a short word, up to three in a long name.
const typoBudget = (len: number) => (len < 8 ? 1 : len < 13 ? 2 : 3)

// Smallest edit distance between a query and the ways a name can be typed: the whole name, its leading
// words, one of its longer words, each with or without spaces and without a bare "and".
function typoDistance(q: string, key: string, max: number): number {
  const drop = (s: string) => s.split(" ").filter((w) => w !== "and")
  const qw = drop(q)
  const qs = qw.join(" ")
  const qj = qw.join("")
  const words = drop(key)
  let best = max + 1
  const tryOne = (a: string, b: string) => {
    if (b.length < a.length && a.length < 6) return // a short query never matches something shorter still
    const d = editDistance(a, b, max)
    if (d < best) best = d
  }
  for (let k = 1; k <= words.length; k++) {
    const head = words.slice(0, k)
    tryOne(qs, head.join(" "))
    tryOne(qj, head.join(""))
  }
  if (qw.length === 1) for (let k = 1; k < words.length; k++) if (words[k].length >= 5) tryOne(qs, words[k])
  return best
}

// Ranked lookup. Tier 1 is literal matching (exact, prefix, word prefix, substring, firm).
// Tier 2 only runs when tier 1 is thin: names within a typo or two of what was typed. It is strict on
// purpose, so a name the index does not have ("acme") gets no unrelated "similar names".
export function searchIndex(ix: IndexData, raw: string, limit = 6): Match[] {
  const q = normalize(raw)
  if (q.length < 2) return []
  const literal: { i: number; rank: number }[] = []
  for (let i = 0; i < ix.all.length; i++) {
    const k = ix.keys[i]
    let rank = -1
    if (k === q) rank = 0
    else if (k.startsWith(q)) rank = 1
    else if (k.includes(` ${q}`)) rank = 2
    else if (q.length >= 3 && k.includes(q)) rank = 3
    else if (q.length >= 3 && (ix.firmKeys[i] === q || ix.firmKeys[i].startsWith(q))) rank = 4
    if (rank >= 0) literal.push({ i, rank })
  }
  const order = (a: { i: number; rank: number }, b: { i: number; rank: number }) =>
    a.rank - b.rank || (a.rank < 4 ? ix.keys[a.i].length - ix.keys[b.i].length : 0) || (ix.all[b.i].score ?? -1) - (ix.all[a.i].score ?? -1)
  literal.sort(order)
  const out: Match[] = literal.slice(0, limit).map((m) => ({ company: ix.all[m.i], exact: true }))
  if (out.length >= 3 || q.length < 4) return out

  const max = typoBudget(q.replace(/ /g, "").length)
  const seen = new Set(literal.map((m) => m.i))
  const fuzzy: { i: number; d: number }[] = []
  for (let i = 0; i < ix.all.length; i++) {
    if (seen.has(i)) continue
    const d = typoDistance(q, ix.keys[i], max)
    if (d <= max) fuzzy.push({ i, d })
  }
  fuzzy.sort((a, b) => a.d - b.d || ix.keys[a.i].length - ix.keys[b.i].length || (ix.all[b.i].score ?? -1) - (ix.all[a.i].score ?? -1))
  for (const f of fuzzy.slice(0, limit - out.length)) out.push({ company: ix.all[f.i], exact: false })
  return out
}

// Index companies closest to a position: same firm first when one is known.
export function neighbors(ix: IndexData, at: { d: number; o: number; score: number }, exclude?: Company) {
  const gap = (c: Scored) => Math.abs(c.score - at.score) + Math.hypot(c.d - at.d, c.o - at.o) / 1000
  const pool = ix.scored.filter((c) => c.slug !== exclude?.slug)
  const sameFirm = exclude
    ? pool.filter((c) => c.firm === exclude.firm).sort((a, b) => gap(a) - gap(b)).slice(0, 3)
    : []
  const taken = new Set(sameFirm.map((c) => c.slug))
  const nearby = pool.filter((c) => !taken.has(c.slug)).sort((a, b) => gap(a) - gap(b)).slice(0, exclude ? 3 : 5)
  return { sameFirm, nearby }
}

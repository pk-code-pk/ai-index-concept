// Illustrative estimator. Every default is a placeholder, not a benchmark.
//
// The reading it takes: AI frees a share of every employee's working time, so with headcount held flat each
// employee carries more revenue. Revenue per employee rises by 1 / (1 - freed share); the added revenue is that
// lift across the whole team, and the EBITDA uplift is the margin earned on it. There is no separate growth
// guess: the freed time is the whole source of the added revenue. The freed hours are not also banked as a
// cost saving.
export type EstimatorInputs = {
  rev: number // annual revenue, $M
  margin: number // EBITDA margin, %
  head: number // headcount
  cost: number // loaded cost per employee, $K
  app: number // share of work AI can touch, %
  imp: number // improvement on that work, %
  real: number // no longer an input (see YEAR_ONE); kept so older share links still parse
  grow: number // no longer used by the model; kept so share links made before it was removed still parse
  cm: number // margin on added revenue, %
  dso: number // receivable days removed
  mult: number // EV to EBITDA multiple
}
export type EstimatorKey = keyof EstimatorInputs

// Revenue and headcount have no default: nothing is assumed about the size of a visitor's business.
export const DEFAULTS: EstimatorInputs = { rev: 0, margin: 12, head: 0, cost: 85, app: 30, imp: 30, real: 25, grow: 2, cm: 30, dso: 5, mult: 10 }
export const BUSINESS_KEYS: EstimatorKey[] = ["rev", "margin", "head", "cost"]
// Half of the full gain is counted in the first year, while the tools are still being rolled out. Fixed, not an input.
export const YEAR_ONE = 0.5
// The most revenue lift the estimate will count in year one, in points.
export const MAX_LIFT = 10
export const ASSUMPTION_KEYS: EstimatorKey[] = ["app", "imp", "cm", "dso", "mult"]
export const LIMITS: Record<EstimatorKey, { max: number; step: number }> = {
  rev: { max: 100000, step: 1 },
  margin: { max: 100, step: 0.5 },
  head: { max: 1000000, step: 1 },
  cost: { max: 2000, step: 1 },
  app: { max: 100, step: 1 },
  imp: { max: 100, step: 1 },
  real: { max: 100, step: 1 },
  grow: { max: 100, step: 0.5 },
  cm: { max: 100, step: 1 },
  dso: { max: 365, step: 1 },
  mult: { max: 100, step: 0.5 },
}

// O1 and O2 answers map to the midpoint of the range each published anchor states.
export const O1_MID = [5, 17.5, 37.5, 62.5, 85]
export const O2_MID = [7.5, 17.5, 37.5, 62.5, 85]

// The same mapping for a rating on the 0 to 10 scale (an index company's or a public company's O1 and O2):
// each answer stands for a rating (1.5, 3.5, 5.5, 7.5, 9.5), so a rating in between reads off the straight
// line between the two nearest answers. A rating of 0 is 0%.
const RATING_AT = [1.5, 3.5, 5.5, 7.5, 9.5]
export function percentFromRating(rating: number, mids: readonly number[]) {
  const xs = [0, ...RATING_AT, 10]
  const ys = [0, ...mids, mids[mids.length - 1]]
  const r = Math.min(10, Math.max(0, rating))
  let i = 0
  while (i < xs.length - 2 && r > xs[i + 1]) i++
  const v = ys[i] + ((ys[i + 1] - ys[i]) * (r - xs[i])) / (xs[i + 1] - xs[i])
  return Math.round(v * 10) / 10
}

// Decimal places each input keeps. The fields, the model and the share link all use the same rounded value.
export const DIGITS: Record<EstimatorKey, number> = { rev: 1, margin: 1, head: 0, cost: 0, app: 1, imp: 1, real: 0, grow: 1, cm: 0, dso: 0, mult: 1 }

export const clampInput = (key: EstimatorKey, v: number) => {
  if (!Number.isFinite(v)) return 0
  const p = 10 ** DIGITS[key]
  return Math.round(Math.min(Math.max(v, 0), LIMITS[key].max) * p) / p
}

export function estimate(i: EstimatorInputs) {
  const rev = i.rev * 1e6
  const ebitda = rev * (i.margin / 100)
  // Labor cannot cost more than everything the business spends: revenue minus EBITDA.
  const costBase = Math.max(rev - ebitda, 0)
  const payroll = i.head * i.cost * 1e3
  const laborCapped = rev > 0 && payroll > costBase
  const labor = laborCapped ? costBase : payroll
  const freedShare = (i.app / 100) * (i.imp / 100) * YEAR_ONE // share of each employee's time freed in year one
  // Each employee gets `freedShare` of their time back, so the same team can carry 1 / (1 - freedShare) times
  // the revenue. The lift is held at 100% (a doubling) so an extreme input cannot run away.
  const growthCap = Math.min(freedShare < 1 ? (freedShare / (1 - freedShare)) * 100 : 100, 100)
  // A first year rarely absorbs more than this: the lift counted is held at MAX_LIFT points however much time is freed.
  const growth = Math.min(growthCap, MAX_LIFT) // revenue lift in %, all of it from the freed time
  const addRev = rev * (growth / 100)
  const uplift = addRev * (i.cm / 100)
  const newMargin = rev + addRev > 0 ? (ebitda + uplift) / (rev + addRev) : 0
  return {
    uplift,
    ebitda,
    upliftPct: ebitda > 0 ? (uplift / ebitda) * 100 : null,
    newMargin: newMargin * 100,
    addRev,
    growth, // revenue lift, %
    growthCap,
    growthCapped: growthCap > MAX_LIFT,
    capacity: labor * freedShare, // the freed hours at loaded cost: redeployed, not added to the uplift
    payroll,
    costBase,
    laborCapped,
    cash: (rev / 365) * i.dso,
    ev: uplift * i.mult,
    fte: i.head * freedShare,
    freedPct: freedShare * 100,
    rpe: i.head > 0 ? (rev + addRev) / i.head : 0,
    rpeNow: i.head > 0 ? rev / i.head : 0,
  }
}

export function money(x: number) {
  const a = Math.abs(x)
  const s = x < 0 ? "-" : ""
  if (a >= 1e9) return `${s}$${(a / 1e9).toFixed(a >= 1e10 ? 1 : 2)}B`
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e8 ? 0 : 1)}M`
  if (a >= 1e3) return `${s}$${Math.round(a / 1e3)}K`
  return `${s}$${Math.round(a)}`
}

import { useEffect, useState } from "react"
import { percentileOf as indexPercentile, quadrantOf as indexQuadrant, type Quadrant } from "@/lib/index-data"

// Data for the index site pages. Every file under src/data/site is written by scripts/fetch-site-data.py
// and loaded on demand, one chunk per dataset, so a page only pays for what it shows.
//   stats      headline numbers, histograms and the quadrant grid (about 9 KB, load it first)
//   companies  all 5,976 companies with firm, co-sponsors, vertical, industry, HQ and scores
//   firms      161 firm profiles with roll-ups
//   verticals  27 sectors with roll-ups
//   comps      public comparables by vertical and industry
//   essay      chart series behind the On Transformation essay (an older snapshot of the index)
//   subscores  Ciridae's nine sub-score ratings per company (numbers only, read once from the firm payloads)
// Scores in these files are Ciridae's published scores. The 12 public companies in src/data/public.json are
// our own AI estimates and never appear here.

export type { Quadrant }
/** Order of every `quad` array in the data: counts of Star, Fortress, Hail Mary, Cooked. */
export const QUADRANTS: readonly Quadrant[] = ["Star", "Fortress", "Hail Mary", "Cooked"]
export type QuadCounts = [star: number, fortress: number, hailMary: number, cooked: number]

export type FirmRef = { slug: string; name: string }
export type VerticalRef = { slug: string; name: string }

export type SiteStats = {
  asOf: string // ISO date the data was fetched
  sourceModified: string | null
  companies: number
  scored: number
  firms: number
  verticals: number
  industries: number
  links: number // firm to company links, co-investments counted once per firm
  multiFirm: number // companies with more than one sponsor
  medD: number
  medO: number
  medScore: number
  meanScore: number
  meanD: number
  meanO: number
  highOpp: number // companies with an opportunity score of 60 or more
  quad: QuadCounts
  hist: { score: number[]; d: number[]; o: number[]; tenths: number[] } // companies per whole number, 0 to 100; tenths is per 0.1 of AI score (index = score x 10)
  cells: [d: number, o: number, count: number][] // every (durability, opportunity) position in use
  comps: { asOf: string | null; verticals: number; segments: number; listings: number; tickers: number }
}

export type SiteCompany = {
  slug: string // same slug as #/result?c= and as the source site
  name: string
  firm: FirmRef // lead sponsor
  co: FirmRef[] // co-sponsors, empty for most
  vertical: VerticalRef | null // null only for the 29 unscored companies
  industry: string | null
  hq: string | null
  domain: string | null
  d: number | null
  o: number | null
  score: number | null
  ret6m: number | null // average 6 month return of its public comps, percent
  retCowork: number | null // same, since the Claude Cowork launch (January 12, 2026)
  quadrant: Quadrant | null
}
export type ScoredCompany = SiteCompany & { d: number; o: number; score: number; quadrant: Quadrant }

export type CompaniesData = {
  all: SiteCompany[] // highest score first, unscored last
  scored: ScoredCompany[]
  bySlug: Map<string, SiteCompany>
  byFirm: Map<string, SiteCompany[]> // lead and co-sponsored companies, by firm slug
  byVertical: Map<string, SiteCompany[]> // by vertical slug
  firms: FirmRef[]
  verticals: VerticalRef[]
  industries: string[]
  medD: number
  medO: number
}

export type SiteFirm = {
  slug: string
  name: string
  aum: number | null // USD billions
  hq: string | null
  website: string | null
  n: number // portfolio companies in the index
  scored: number
  dealTeam: number | null
  avgScore: number | null // as published by Ciridae
  medScore?: number
  min: number | null
  max: number | null
  avgD: number | null
  avgO: number | null
  gap: number | null // avgD minus avgO, the essay's "margin of safety"
  quad: QuadCounts
  sectors: [verticalSlug: string, count: number][]
}
export type FirmsData = { all: SiteFirm[]; bySlug: Map<string, SiteFirm> }

export type SiteVertical = {
  slug: string
  name: string
  n: number
  scored: number
  medD: number
  meanD: number
  medO: number
  meanO: number
  medScore: number
  meanScore: number
  gap: number // meanD minus meanO
  quad: QuadCounts
  firms: [firmSlug: string, count: number][] // ten most active sponsors
  industries: [name: string, count: number][]
  top: string[] // slugs of the five highest scores
  comps: { n: number; move6m: number | null; moveCowork: number | null } | null
}
export type VerticalsData = { all: SiteVertical[]; bySlug: Map<string, SiteVertical> }

export type PublicComp = {
  ticker: string
  name: string
  exchange: string | null
  mcapB: number | null
  price: number | null
  beta: number | null
  pe: number | null
  ps: number | null
  evEbitda: number | null
  ret6m: number | null
  retCowork: number | null
  rank: number | null
}
export type CompSegment = { industry: string; n: number; avgD: number | null; avgO: number | null; move6m: number | null; moveCowork: number | null; comps: PublicComp[] }
export type CompVertical = { slug: string; name: string; n: number; avgD: number | null; avgO: number | null; move6m: number | null; moveCowork: number | null; segments: CompSegment[] }
export type PublicCompsData = { asOf: string | null; verticals: CompVertical[]; bySlug: Map<string, CompVertical> }

/** Chart series from the essay. Counts come from the essay's own snapshot (5,425 companies), not the live index. */
export type EssayData = {
  published: string
  thresholds: { d: number; o: number }
  quadrants: { n: number; quad: QuadCounts; cells: [d: number, o: number, count: number, quadrant: number][] }
  mosCompany: { regression: { slope: number; intercept: number; r2: number; ciLow: number; ciHigh: number }; points: [margin: number, compReturn: number, vertical: number][] }
  mosFirm: { stats: { corr: number; slope: number; rSquared: number; n: number }; points: { slug: string; name: string; gap: number; compReturn6m: number; n: number; avgScore: number; avgD: number; avgO: number }[] }
  predictors: { label: string; r: number; r2: number }[]
  mosByVertical: { slug: string; name: string; n: number; gap: number; avgD: number; avgO: number }[]
  firmSplit: { slug: string; name: string; n: number; quad: QuadCounts }[]
  sleeves: { slug: string; name: string; avg: number; dots: { name: string; vertical: string | null; kind: string; margin: number; d: number; o: number }[] }[]
  alpha: { slug: string; name: string; total: number; sectorBeta: number; alpha: number; n: number }[]
  timeline: { labels: string[]; dates: string[]; series: number[][] }
}

export const SUB_CODES = ["D1", "D2", "D3", "D4", "D5", "O1", "O2", "O3", "O4"] as const
export type SubCode = (typeof SUB_CODES)[number]
/** Ciridae's nine ratings for one company: five durability factors, four opportunity factors, each a whole number from 0 to 10. */
export type SubScores = Record<SubCode, number>
/**
 * Ratings by company slug, for every scored company. Durability is the mean of D1..D5 times 10 and opportunity
 * the mean of O1..O4 times 10: the ratings reproduce the published scores for all 5,947 scored companies.
 * Numbers only. Ciridae's reasoning for each rating is on its own company page and is not copied here.
 */
export type SubScoresData = { fetched: string | null; size: number; get: (slug: string) => SubScores | null }

export type SiteDataMap = {
  stats: SiteStats
  companies: CompaniesData
  firms: FirmsData
  verticals: VerticalsData
  comps: PublicCompsData
  essay: EssayData
  subscores: SubScoresData
}
export type SiteDataName = keyof SiteDataMap

// ---------- raw shapes, as written by the script ----------
type RawCompanyRow = [string, string, number, number[], number | null, number | null, string | null, string | null, number | null, number | null, number | null, number | null, number | null]
type RawCompanies = { firms: [string, string][]; verticals: [string, string][]; industries: string[]; rows: RawCompanyRow[] }
type RawComp = [string, string, string | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null, number | null]
type RawComps = { asOf: string | null; verticals: (Omit<CompVertical, "segments"> & { segments: (Omit<CompSegment, "comps"> & { comps: RawComp[] })[] })[] }
type Rows = (string | number | null)[][]
type RawSubScores = { fetched: string | null; rows: Record<string, string> } // one character per rating, 0 to 9 then a for 10, in SUB_CODES order
type RawEssay = Omit<EssayData, "mosFirm" | "predictors" | "mosByVertical" | "firmSplit" | "sleeves" | "alpha"> & {
  mosFirm: { stats: EssayData["mosFirm"]["stats"]; points: Rows }
  predictors: Rows
  mosByVertical: { rows: Rows }
  firmSplit: { rows: Rows }
  sleeves: { slug: string; name: string; avg: number; dots: Rows }[]
  alpha: { rows: Rows }
  verticals: string[]
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
const bySlugMap = <T extends { slug: string }>(xs: T[]) => new Map(xs.map((x) => [x.slug, x]))
const push = <T,>(map: Map<string, T[]>, key: string, item: T) => {
  const list = map.get(key)
  if (list) list.push(item)
  else map.set(key, [item])
}

function buildCompanies(raw: RawCompanies): CompaniesData {
  const firms = raw.firms.map(([slug, name]) => ({ slug, name }))
  const verticals = raw.verticals.map(([slug, name]) => ({ slug, name }))
  const scoredRows = raw.rows.filter((r) => r[8] !== null && r[9] !== null && r[10] !== null)
  const medD = median(scoredRows.map((r) => r[8] as number))
  const medO = median(scoredRows.map((r) => r[9] as number))
  const byFirm = new Map<string, SiteCompany[]>()
  const byVertical = new Map<string, SiteCompany[]>()
  const all = raw.rows.map(([slug, name, firm, co, vertical, industry, hq, domain, d, o, score, ret6m, retCowork]): SiteCompany => {
    const c: SiteCompany = {
      slug,
      name,
      firm: firms[firm],
      co: co.map((i) => firms[i]),
      vertical: vertical === null ? null : verticals[vertical],
      industry: industry === null ? null : raw.industries[industry],
      hq,
      domain,
      d,
      o,
      score,
      ret6m,
      retCowork,
      quadrant: d === null || o === null || score === null ? null : indexQuadrant(d, o, { medD, medO }),
    }
    push(byFirm, c.firm.slug, c)
    for (const f of c.co) push(byFirm, f.slug, c)
    if (c.vertical) push(byVertical, c.vertical.slug, c)
    return c
  })
  return { all, scored: all.filter((c): c is ScoredCompany => c.quadrant !== null), bySlug: bySlugMap(all), byFirm, byVertical, firms, verticals, industries: raw.industries, medD, medO }
}

function buildComps(raw: RawComps): PublicCompsData {
  const verticals = raw.verticals.map((v) => ({
    ...v,
    segments: v.segments.map((s) => ({
      ...s,
      comps: s.comps.map(([ticker, name, exchange, mcapB, price, beta, pe, ps, evEbitda, ret6m, retCowork, rank]): PublicComp => ({ ticker, name, exchange, mcapB, price, beta, pe, ps, evEbitda, ret6m, retCowork, rank })),
    })),
  }))
  return { asOf: raw.asOf, verticals, bySlug: bySlugMap(verticals) }
}

function buildEssay(raw: RawEssay): EssayData {
  const s = (v: string | number | null) => v as string
  const n = (v: string | number | null) => v as number
  return {
    published: raw.published,
    thresholds: raw.thresholds,
    quadrants: raw.quadrants,
    mosCompany: raw.mosCompany,
    mosFirm: { stats: raw.mosFirm.stats, points: raw.mosFirm.points.map((p) => ({ slug: s(p[0]), name: s(p[1]), gap: n(p[2]), compReturn6m: n(p[3]), n: n(p[4]), avgScore: n(p[5]), avgD: n(p[6]), avgO: n(p[7]) })) },
    predictors: raw.predictors.map((p) => ({ label: s(p[0]), r: n(p[1]), r2: n(p[2]) })),
    mosByVertical: raw.mosByVertical.rows.map((p) => ({ slug: s(p[0]), name: s(p[1]), n: n(p[2]), gap: n(p[3]), avgD: n(p[4]), avgO: n(p[5]) })),
    firmSplit: raw.firmSplit.rows.map((p) => ({ slug: s(p[0]), name: s(p[1]), n: n(p[2]), quad: [n(p[3]), n(p[4]), n(p[5]), n(p[6])] })),
    sleeves: raw.sleeves.map((f) => ({
      slug: f.slug,
      name: f.name,
      avg: f.avg,
      dots: f.dots.map((d) => ({ name: s(d[0]), vertical: raw.verticals[n(d[1])] ?? null, kind: s(d[2]), margin: n(d[3]), d: n(d[4]), o: n(d[5]) })),
    })),
    alpha: raw.alpha.rows.map((p) => ({ slug: s(p[0]), name: s(p[1]), total: n(p[2]), sectorBeta: n(p[3]), alpha: n(p[4]), n: n(p[5]) })),
    timeline: raw.timeline,
  }
}

function buildSubScores(raw: RawSubScores): SubScoresData {
  const rows = new Map(Object.entries(raw.rows))
  return {
    fetched: raw.fetched,
    size: rows.size,
    get: (slug) => {
      const packed = rows.get(slug)
      if (!packed || packed.length !== SUB_CODES.length) return null
      return Object.fromEntries(SUB_CODES.map((code, i) => [code, parseInt(packed[i], 16)])) as SubScores
    },
  }
}

const LOADERS: { [K in SiteDataName]: () => Promise<SiteDataMap[K]> } = {
  stats: () => import("@/data/site/stats.json").then((m) => m.default as unknown as SiteStats),
  companies: () => import("@/data/site/companies.json").then((m) => buildCompanies(m.default as unknown as RawCompanies)),
  firms: () => import("@/data/site/firms.json").then((m) => ({ all: m.default as unknown as SiteFirm[], bySlug: bySlugMap(m.default as unknown as SiteFirm[]) })),
  verticals: () => import("@/data/site/verticals.json").then((m) => ({ all: m.default as unknown as SiteVertical[], bySlug: bySlugMap(m.default as unknown as SiteVertical[]) })),
  comps: () => import("@/data/site/public-comps.json").then((m) => buildComps(m.default as unknown as RawComps)),
  essay: () => import("@/data/site/essay.json").then((m) => buildEssay(m.default as unknown as RawEssay)),
  subscores: () => import("@/data/site/subscores.json").then((m) => buildSubScores(m.default as unknown as RawSubScores)),
}

const cache: { [K in SiteDataName]?: Promise<SiteDataMap[K]> } = {}
const ready: Partial<SiteDataMap> = {}

/** Loads one dataset. The first call fetches its chunk, every later call returns the same promise. */
export function loadSiteData<K extends SiteDataName>(name: K): Promise<SiteDataMap[K]> {
  const hit = cache[name] as Promise<SiteDataMap[K]> | undefined
  if (hit) return hit
  const p = LOADERS[name]().then((d) => {
    ready[name] = d
    return d
  })
  ;(cache as Record<string, unknown>)[name] = p
  return p
}

/** One dataset for a component: null until it has loaded, then the same object on every render and every page. */
export function useSiteData<K extends SiteDataName>(name: K, enabled = true): SiteDataMap[K] | null {
  const [data, setData] = useState<SiteDataMap[K] | null>(() => (ready[name] as SiteDataMap[K] | undefined) ?? null)
  useEffect(() => {
    if (!enabled) return
    let live = true
    void loadSiteData(name).then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [name, enabled])
  return data
}

// ---------- selectors ----------
/** A company by slug (the same slug the result page and the source site use). */
export const companyBySlug = (data: CompaniesData, slug: string) => data.bySlug.get(slug)
/** A firm profile by slug. */
export const firmBySlug = (data: FirmsData, slug: string) => data.bySlug.get(slug)
/** A sector by slug. These are the 27 index verticals, not the three verticals of the public estimates in public.json. */
export const verticalBySlug = (data: VerticalsData, slug: string) => data.bySlug.get(slug)
/** Every company a firm sponsors, lead or co-sponsor, highest score first. */
export const companiesOfFirm = (data: CompaniesData, firmSlug: string): SiteCompany[] => data.byFirm.get(firmSlug) ?? []
/** Every company in a vertical, highest score first. */
export const companiesOfVertical = (data: CompaniesData, verticalSlug: string): SiteCompany[] => data.byVertical.get(verticalSlug) ?? []

/** Quadrant from the index medians. Ties go up, exactly as on the result page. */
export const quadrantOf = (d: number, o: number, medians: { medD: number; medO: number }): Quadrant => indexQuadrant(d, o, medians)

const sortedScores = new WeakMap<SiteStats, number[]>()
/** Share of scored companies strictly below this AI score, 0 to 100. Counted exactly, by the same function as the result page. */
export function percentileOf(score: number, stats: SiteStats): number {
  let sorted = sortedScores.get(stats)
  if (!sorted) {
    // published scores have one decimal, so the per-tenth counts rebuild the full sorted list
    sorted = []
    stats.hist.tenths.forEach((count, i) => {
      for (let k = 0; k < count; k++) sorted!.push(i / 10)
    })
    sortedScores.set(stats, sorted)
  }
  return indexPercentile(score, { hist: stats.hist.score, n: stats.scored, sorted })
}

/** Rank of a value in a list, 1 is highest. Equal values share the better rank. */
export function rankOf(value: number, values: (number | null | undefined)[]): number {
  let higher = 0
  for (const v of values) if (v != null && v > value) higher++
  return higher + 1
}

/** Median of the numbers in a list, ignoring nulls. Null when there are none. */
export function medianOf(values: (number | null | undefined)[]): number | null {
  const xs = values.filter((v): v is number => v != null)
  return xs.length ? median(xs) : null
}

/** Quadrant counts for any set of companies, in QUADRANTS order. */
export function quadCounts(companies: SiteCompany[]): QuadCounts {
  const out: QuadCounts = [0, 0, 0, 0]
  for (const c of companies) if (c.quadrant) out[QUADRANTS.indexOf(c.quadrant)]++
  return out
}

/** The matching page on ai-transformation.fyi, for SourceNote and "read the original" links. */
export const SOURCE = {
  home: "https://ai-transformation.fyi/",
  companies: "https://ai-transformation.fyi/companies",
  company: (slug: string) => `https://ai-transformation.fyi/companies/${slug}`,
  firms: "https://ai-transformation.fyi/funds",
  chart: "https://ai-transformation.fyi/chart",
  comps: "https://ai-transformation.fyi/public-comps",
  methodology: "https://ai-transformation.fyi/methodology",
  essay: "https://ai-transformation.fyi/on-transformation",
} as const

/** "2026-12-02" to "December 2, 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
}

import { useCallback, useMemo } from "react"
import { ArrowRightIcon } from "lucide-react"
import { FilterBar, PageHeader, SiteShell, SourceNote, int, useQueryState } from "@/components/site"
import { CompanyField, OTHER, type FieldGroup, type FieldLayout } from "@/components/site/chart/CompanyField"
import { QuadrantFilter } from "@/components/site/chart/QuadrantFilter"
import { Segmented } from "@/components/site/chart/Segmented"
import { QUAD_SLUG, quadFromSlug } from "@/components/site/chart/quadrants"
import { href, type RouteOf } from "@/lib/route"
import { SOURCE, companyBySlug, quadCounts, useSiteData, type ScoredCompany } from "@/lib/site-data"
import { hasAny } from "@/lib/site-query"

// The arrangement rides in the `color` key for now: it is the one free key this page has (dots are always coloured
// by quadrant, so the key had no other job). Asked for in the builder report: add "by" to SITE_KEYS.chart in
// lib/route.ts, then change this constant.
const LAYOUT_KEY = "color"
const LAYOUTS = [
  { value: "map", label: "Map" },
  { value: "sector", label: "Sectors" },
  { value: "firm", label: "Firms" },
  { value: "score", label: "AI score" },
] as const
const CAPTION: Record<FieldLayout, string> = {
  map: "One dot per company, placed by durability (left to right) and opportunity (bottom to top). Companies with the same two scores gather around their shared position.",
  sector: "The same dots, gathered by sector, in order of median AI score. Inside a sector they are sorted by quadrant, clockwise from the top: Star, Fortress, Hail Mary, Cooked.",
  firm: "The same dots, gathered by lead sponsor: the 18 firms with the most scored companies, then every other firm's companies in one band, sorted by quadrant from left to right.",
  score: "The same dots, stacked at their whole-number AI score. In each column Star companies sit at the base, then Fortress, Hail Mary and Cooked.",
}
const TOP_FIRMS = 18
const FILTER_KEYS = ["firm", "vertical", "industry", "quad"]
const LINK = "rounded-sm text-[#c9cfda] underline decoration-white/25 underline-offset-4 outline-none hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"

// One field of dots, one per scored company. The visitor re-arranges it and the dots travel; filters light the
// matching companies and dim the rest. The arrangement, the filters and a marked company all ride in the query.
export default function Chart({ route }: { route: RouteOf<"chart"> }) {
  const stats = useSiteData("stats")
  const data = useSiteData("companies")
  const verticals = useSiteData("verticals")
  const [query, setQuery] = useQueryState(route)
  const layout: FieldLayout = LAYOUTS.find((l) => l.value === query[LAYOUT_KEY])?.value ?? "map"
  const quad = quadFromSlug(query.quad)

  // a filter value that names nothing in the data (an old link) is ignored instead of dimming everything
  const firm = data?.firms.some((f) => f.slug === query.firm) ? query.firm : undefined
  const vertical = data?.verticals.some((v) => v.slug === query.vertical) ? query.vertical : undefined
  const industry = data?.industries.includes(query.industry ?? "") ? query.industry : undefined

  // everything but the quadrant filter: the four counts are for this set, so they show what a quadrant would keep
  const inBase = useCallback((c: ScoredCompany) => (!firm || c.firm.slug === firm || c.co.some((f) => f.slug === firm)) && (!vertical || c.vertical?.slug === vertical) && (!industry || c.industry === industry), [firm, vertical, industry])
  const filtered = !!(firm || vertical || industry || quad)
  const isLit = useMemo(() => (filtered ? (c: ScoredCompany) => inBase(c) && (!quad || c.quadrant === quad) : null), [filtered, inBase, quad])
  const base = useMemo(() => (data ? (firm || vertical || industry ? data.scored.filter(inBase) : data.scored) : null), [data, firm, vertical, industry, inBase])
  const counts = useMemo(() => (base ? quadCounts(base) : (stats?.quad ?? null)), [base, stats])
  const shown = useMemo(() => (base ? (quad ? base.filter((c) => c.quadrant === quad).length : base.length) : null), [base, quad])

  const sectorGroups = useMemo<FieldGroup[]>(() => (verticals ? [...verticals.all].sort((a, b) => b.medScore - a.medScore).map((v) => ({ key: v.slug, title: v.name, sub: `${int(v.scored)} · median ${v.medScore.toFixed(1)}`, href: href.sector(v.slug) })) : []), [verticals])
  const firmGroups = useMemo<FieldGroup[]>(() => {
    if (!data) return []
    const lead = new Map<string, { name: string; n: number }>()
    for (const c of data.scored) {
      const hit = lead.get(c.firm.slug)
      if (hit) hit.n++
      else lead.set(c.firm.slug, { name: c.firm.name, n: 1 })
    }
    const ranked = [...lead].sort((a, b) => b[1].n - a[1].n)
    const top = ranked.slice(0, TOP_FIRMS)
    const restN = ranked.slice(TOP_FIRMS).reduce((n, [, f]) => n + f.n, 0)
    return [...top.map(([slug, f]) => ({ key: slug, title: f.name, sub: `${int(f.n)} companies`, href: href.firm(slug) })), { key: OTHER, title: `${int(ranked.length - TOP_FIRMS)} other firms`, sub: `${int(restN)} companies`, href: href.firms() }]
  }, [data])

  const marked = data && query.c ? companyBySlug(data, query.c) : undefined
  const industries = useMemo(() => {
    if (!data) return []
    if (!vertical) return data.industries.map((i) => ({ value: i, label: i }))
    const seen = new Map<string, number>()
    for (const c of data.byVertical.get(vertical) ?? []) if (c.industry) seen.set(c.industry, (seen.get(c.industry) ?? 0) + 1)
    return [...seen].sort((a, b) => b[1] - a[1]).map(([i, count]) => ({ value: i, label: i, count }))
  }, [data, vertical])
  const firms = useMemo(() => (data?.firms ?? []).map((f) => ({ value: f.slug, label: f.name })).sort((a, b) => a.label.localeCompare(b.label)), [data])
  const sectors = useMemo(() => (data?.verticals ?? []).map((v) => ({ value: v.slug, label: v.name, count: data?.byVertical.get(v.slug)?.length })).sort((a, b) => a.label.localeCompare(b.label)), [data])
  const unscored = stats ? stats.companies - stats.scored : null

  return (
    <SiteShell current="chart" title="Chart" source={SOURCE.chart}>
      <PageHeader title="Durability against opportunity" lede="Every scored company in the index as one dot. Re-arrange the field and the same dots regroup: by Ciridae's two scores, by sector, by firm or by AI score." asOf={stats?.asOf ?? null} />
      <FilterBar
        selects={[
          { key: "firm", all: "All firms", value: firm, options: firms, onChange: (v) => setQuery({ firm: v }) },
          { key: "vertical", all: "All sectors", value: vertical, options: sectors, onChange: (v) => setQuery({ vertical: v, industry: null }) },
          { key: "industry", all: "All industries", value: industry, options: industries, onChange: (v) => setQuery({ industry: v }) },
        ]}
        onClear={hasAny(query, FILTER_KEYS) ? () => setQuery({ firm: null, vertical: null, industry: null, quad: null }) : undefined}
        action={<Segmented value={layout} options={LAYOUTS} onChange={(v) => setQuery({ [LAYOUT_KEY]: v === "map" ? null : v })} label="Arrange the companies by" testId="layout" />}
      />
      <QuadrantFilter className="mt-6" counts={counts} value={quad} onChange={(q) => setQuery({ quad: q ? QUAD_SLUG[q] : null })} />
      <CompanyField
        className="mt-8"
        companies={data && verticals ? data.scored : null}
        layout={layout}
        isLit={isLit}
        medD={stats?.medD ?? 66}
        medO={stats?.medO ?? 52.5}
        medScore={stats?.medScore ?? 54.5}
        sectors={sectorGroups}
        firms={firmGroups}
        markSlug={marked?.quadrant ? marked.slug : undefined}
        itemHref={href.company}
      />
      <p className="mt-5 max-w-[86ch] text-[13px] leading-relaxed text-muted-foreground" data-testid="chart-caption">
        {CAPTION[layout]}
      </p>
      <div className="mt-8 flex flex-col gap-3 border-t border-[var(--hairline)] pt-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-10">
        <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground tabular-nums" aria-live="polite" data-testid="chart-count">
          {shown === null || !stats ? (
            "Loading companies"
          ) : (
            <>
              {filtered ? `${int(shown)} of ${int(stats.scored)} scored companies are lit.` : `${int(shown)} scored companies.`}
              {unscored ? ` ${int(unscored)} listed companies have no score yet and are not shown.` : ""}
              {marked?.quadrant && (
                <>
                  {" "}
                  Marked:{" "}
                  <a href={href.company(marked.slug)} className={LINK} data-testid="chart-marked">
                    {marked.name}
                  </a>
                  .
                </>
              )}
            </>
          )}
        </p>
        <a href={href.companies({ firm, vertical, industry, quad: query.quad })} className="press inline-flex shrink-0 items-center gap-1.5 rounded-sm text-sm text-white outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring" data-testid="chart-table-link">
          {filtered ? "See these companies as a table" : "See every company as a table"}
          <ArrowRightIcon className="size-3.5" />
        </a>
      </div>
      <SourceNote href={SOURCE.chart} className="mt-6">
        Scores are Ciridae's published opinions. The original chart is on
      </SourceNote>
    </SiteShell>
  )
}

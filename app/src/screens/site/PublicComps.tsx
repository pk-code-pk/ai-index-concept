import { useEffect, useMemo, useState } from "react"
import { ArrowRightIcon } from "lucide-react"
import { FilterBar, PageHeader, Section, SiteShell, SourceNote, StatRow, int, useQueryState } from "@/components/site"
import { COMP_SORT, COMP_SORT_KEYS, GroupedComps, OurEstimates, SECTOR_SORT, SECTOR_SORT_KEYS, SearchResults, SectorsTable } from "@/components/site/comps/CompsTables"
import { ReturnsField } from "@/components/site/comps/ReturnsField"
import { usePublic } from "@/components/site/comps/usePublic"
import { href, type RouteOf } from "@/lib/route"
import { SOURCE, longDate, useSiteData } from "@/lib/site-data"
import { hasAny, readSort, sortValue } from "@/lib/site-query"

// Ciridae's public comparables: the listed companies it matches to each sector and industry of the index.
// One field shows every listing on a shared six month return axis; choosing a sector opens it into its
// industries and the tables under it follow. This app's own twelve 10-K estimates sit in their own section.

const LINK = "rounded-sm text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"

function useWide() {
  const [wide, setWide] = useState(() => typeof matchMedia !== "function" || matchMedia("(min-width: 640px)").matches)
  useEffect(() => {
    const mq = matchMedia("(min-width: 640px)")
    const on = () => setWide(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return wide
}

export default function PublicComps({ route }: { route: RouteOf<"public-comps"> }) {
  const stats = useSiteData("stats")
  const comps = useSiteData("comps")
  const ours = usePublic()
  const wide = useWide()
  const [query, setQuery] = useQueryState(route)
  const vertical = (query.vertical && comps?.bySlug.get(query.vertical)) || null
  const industry = vertical?.segments.some((s) => s.industry === query.industry) ? query.industry : undefined
  const sectorSort = readSort(query, SECTOR_SORT_KEYS, SECTOR_SORT)
  const compSort = readSort(query, COMP_SORT_KEYS, COMP_SORT)
  const ourTickers = useMemo(() => new Set(ours ? [...ours.byTicker.keys()] : []), [ours])
  const marketDate = comps?.asOf ?? stats?.comps.asOf ?? null
  const unplaced = useMemo(() => (comps ? comps.verticals.reduce((n, v) => n + v.segments.reduce((m, s) => m + s.comps.filter((c) => c.ret6m === null).length, 0), 0) : 0), [comps])
  const openSector = (slug: string | null | undefined) => setQuery({ vertical: slug ?? null, industry: null, sort: null }, { push: true })

  return (
    <SiteShell current="public-comps" title={vertical ? `${vertical.name} public comps` : "Public comps"} source={SOURCE.comps}>
      <PageHeader
        title="Public comps"
        lede="The listed companies Ciridae matches to each sector and industry in the index, with their market value, multiples and recent returns."
        asOf={stats?.asOf ?? null}
        stamp={marketDate ? `market data from ${longDate(marketDate)}, older than the index data` : undefined}
      />
      <StatRow
        items={[
          { label: "Listed companies", value: stats?.comps.tickers ?? null, testId: "stat-tickers" },
          { label: "Industry groups", value: stats?.comps.segments ?? null },
          { label: "Sectors", value: stats?.comps.verticals ?? null },
        ]}
      />

      <Section
        id="returns"
        title={vertical ? vertical.name : "Six month returns, sector by sector"}
        lede={
          vertical
            ? "Its listed comparables, opened into industries. Each dot is one listing; the tick on the sector row is Ciridae's average move for the sector."
            : "Each dot is one listed comparable, placed by its six month return. The tick on a row is Ciridae's average move for that sector. Choose a sector to open it into its industries."
        }
      >
        <FilterBar
          className="mb-8"
          search={{ value: query.q ?? "", onChange: (q) => setQuery({ q }), placeholder: "Find a listed company or ticker", label: "Find a listed company or ticker" }}
          selects={[
            { key: "vertical", all: "All sectors", value: vertical?.slug, options: (comps?.verticals ?? []).map((v) => ({ value: v.slug, label: v.name })), onChange: openSector },
            ...(vertical ? [{ key: "industry", all: "All industries", value: industry, options: vertical.segments.map((s) => ({ value: s.industry, label: s.industry, count: s.comps.length })), onChange: (i: string | undefined) => setQuery({ industry: i ?? null }) }] : []),
          ]}
          onClear={hasAny(query, ["q", "vertical", "industry"]) ? () => setQuery({ q: null, vertical: null, industry: null, sort: null }, { push: !!vertical }) : undefined}
        />
        {comps ? (
          <ReturnsField comps={comps} open={vertical?.slug} search={query.q} ours={ourTickers} onOpen={openSector} expand={wide}>
            <p className="pt-4 text-[13px] leading-relaxed text-muted-foreground">
              Prices are from {marketDate ? longDate(marketDate) : "an earlier date"}, so these returns stop there; the index scores are newer. Returns beyond -75% or +125% sit at the edge of the axis.
              {unplaced > 0 ? ` ${int(unplaced)} listings have no six month return and are only in the tables.` : ""}
              {ourTickers.size > 0 && (
                <>
                  {" "}
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span aria-hidden="true" className="size-2.5 rounded-full border-[1.5px] border-brand" />A ring marks a company this app has also scored itself.
                  </span>
                </>
              )}
            </p>
            <div className="pt-10" data-testid="comps-tables">
              {vertical ? (
                <>
                  <StatRow
                    className="mb-2"
                    items={[
                      { label: "Index companies", value: vertical.n, href: href.sector(vertical.slug), note: "Open the sector" },
                      { label: "Average durability", value: vertical.avgD, digits: 1 },
                      { label: "Average opportunity", value: vertical.avgO, digits: 1 },
                      { label: "Average 6 month move", value: vertical.move6m, digits: 1, suffix: "%", prefix: vertical.move6m !== null && vertical.move6m > 0 ? "+" : undefined },
                    ]}
                  />
                  <GroupedComps vertical={vertical} industry={industry} q={query.q} sort={compSort} onSort={(next) => setQuery({ sort: sortValue(next, COMP_SORT) })} ours={ours} onClear={() => setQuery({ q: null, industry: null })} />
                </>
              ) : query.q ? (
                <SearchResults comps={comps} q={query.q} />
              ) : (
                <SectorsTable comps={comps} sort={sectorSort} onSort={(next) => setQuery({ sort: sortValue(next, SECTOR_SORT) })} />
              )}
            </div>
          </ReturnsField>
        ) : (
          <div className="h-[760px] animate-pulse rounded-lg bg-white/[0.04]" role="status" aria-label="Loading the comparables" />
        )}
        <SourceNote href={SOURCE.comps} className="mt-8">
          Comparables, market data and sector averages are Ciridae's, as published on
        </SourceNote>
      </Section>

      <Section
        id="estimates"
        title="Scored by this app, not by Ciridae"
        lede="A separate set. Ciridae publishes market data for its public comparables, not AI scores. These listed companies have scores that this app estimated with an AI model from each company's 10-K."
        action={
          <a href={href.methodology("public")} className="press inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--line)] px-4 text-[13px] text-white outline-none hover:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-ring">
            How these are estimated
            <ArrowRightIcon className="size-3.5" />
          </a>
        }
      >
        <OurEstimates ours={ours} />
        <p className="mt-6 max-w-[70ch] text-[13px] leading-relaxed text-muted-foreground">
          AI-estimated from the 10-K against Ciridae's rubric and calibrated on Ciridae's ratings of comparable private companies. They are not Ciridae's scores and are not counted in any index figure.{" "}
          {ours ? `${ours.list.filter((c) => comps?.verticals.some((v) => v.segments.some((s) => s.comps.some((x) => x.ticker.toUpperCase() === c.ticker.toUpperCase())))).length} of the ${ours.list.length} also appear among Ciridae's comparables above, where a ring marks them. ` : ""}
          <a href={href.methodology("public")} className={LINK}>
            Read the method
          </a>
        </p>
      </Section>
    </SiteShell>
  )
}

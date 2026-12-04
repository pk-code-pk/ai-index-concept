import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
import { BAR, LINK, f1 } from "@/components/result/Parts"
import { Progress } from "@/components/ui/progress"
import { QUESTIONS } from "@/lib/assessment"
import { href } from "@/lib/route"
import { SOURCE, SUB_CODES, companiesOfVertical, medianOf, useSiteData, type SubCode } from "@/lib/site-data"

// Two additions to the result page for a company in Ciridae's index, both fed by the index site data:
// where the company sits (sector, industry, sponsors, with links into the index pages) and Ciridae's nine
// ratings behind its two scores. Only the ratings are shown. The reasoning for each is Ciridae's own text,
// so the page links to their write-up instead of repeating it.

const signedPct = (x: number) => `${x > 0 ? "+" : x < 0 ? "-" : ""}${Math.abs(x).toFixed(1)}%`

/** Sector, industry, headquarters, sponsors and the public comparables' returns, under the result header. */
export function IndexFacts({ slug }: { slug: string }) {
  const data = useSiteData("companies")
  const c = data?.bySlug.get(slug)
  if (!c) return null
  const rows: { label: string; value: ReactNode; id: string }[] = []
  if (c.vertical)
    rows.push({
      id: "sector",
      label: "Sector",
      value: (
        <>
          <a href={href.sector(c.vertical.slug)} className={LINK} data-testid="fact-sector-link">
            {c.vertical.name}
          </a>
          {c.industry ? `, ${c.industry}` : ""}
        </>
      ),
    })
  if (c.hq) rows.push({ id: "hq", label: "Headquarters", value: c.hq })
  rows.push({
    id: "sponsors",
    label: c.co.length ? "Sponsors" : "Sponsor",
    value: [c.firm, ...c.co].map((f, i) => (
      <span key={f.slug}>
        {i > 0 && ", "}
        <a href={href.firm(f.slug)} className={LINK} data-testid="fact-firm-link">
          {f.name}
        </a>
      </span>
    )),
  })
  if (c.ret6m !== null)
    rows.push({
      id: "comps",
      label: "Public comparables",
      value: `${signedPct(c.ret6m)} over 6 months${c.retCowork !== null ? `, ${signedPct(c.retCowork)} since January 12, 2026` : ""}`,
    })
  return (
    <dl className="mt-6 grid max-w-[58ch] grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-[15px] leading-relaxed" data-testid="index-facts">
      {rows.map((r) => (
        <div key={r.id} className="contents">
          <dt className="text-muted-foreground">{r.label}</dt>
          <dd className="text-[#dfe4ee] tabular-nums" data-testid={`fact-${r.id}`}>
            {r.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/**
 * Ciridae's nine ratings for an index company, in the same rows the public companies use for their evidence.
 * Each bar carries a tick at the median rating of the company's sector, so a rating reads as strong or weak
 * for its kind of business at a glance. The bars draw once, when the list first comes into view.
 */
export function IndexRatings({ slug, name }: { slug: string; name: string }) {
  const data = useSiteData("companies")
  const subs = useSiteData("subscores")
  const c = data?.bySlug.get(slug)
  const ratings = subs?.get(slug) ?? null
  const list = useRef<HTMLDivElement>(null)
  const [drawn, setDrawn] = useState(false)
  const ready = !!ratings
  useEffect(() => {
    const el = list.current
    if (!el || !ready) return
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setDrawn(true), { rootMargin: "0px 0px -15% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [ready])

  // the yardstick: the median of each rating across the company's sector (the whole index if it has none)
  const peers = useMemo(() => {
    if (!data || !subs) return null
    const set = c?.vertical ? companiesOfVertical(data, c.vertical.slug) : data.scored
    const all = set.map((p) => subs.get(p.slug)).filter((r) => r !== null)
    const median = Object.fromEntries(SUB_CODES.map((k) => [k, medianOf(all.map((r) => r[k])) ?? 0])) as Record<SubCode, number>
    return { median, n: all.length, where: c?.vertical ? c.vertical.name : "index", label: c?.vertical ? `${c.vertical.name} median` : "Index median" }
  }, [data, subs, c])

  if (!c || !ratings || !peers || c.d === null || c.o === null) return null
  const groups = [
    { dim: "D" as const, label: "Durability", total: c.d, about: "How well the position holds against AI", count: "five" },
    { dim: "O" as const, label: "Opportunity", total: c.o, about: "How much AI upside is still unrealized", count: "four" },
  ]
  return (
    <div ref={list} data-testid="index-ratings">
      {groups.map((g) => (
        <div key={g.dim} className="mt-12 first:mt-0">
          <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.14] pb-3">
            <h3 className="text-[19px] font-medium tracking-[-0.01em]">{g.label}</h3>
            <p className="text-sm text-muted-foreground">
              {g.about}. <span className="text-white tabular-nums">{f1(g.total)}</span> of 100
            </p>
          </div>
          <ul>
            {QUESTIONS.filter((q) => q.dim === g.dim).map((q) => {
              const code = q.code as SubCode
              const score = ratings[code]
              const median = peers.median[code]
              const gap = score - median
              return (
                <li key={q.code} data-testid="index-rating" data-code={q.code} className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-3 border-b border-white/[0.08] py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center">
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <h4 className="truncate font-sans text-[15px] font-medium text-white">{q.topic}</h4>
                      <p className="w-[64px] shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                        <span className="text-[22px] leading-none font-medium text-white" data-testid="index-rating-score">
                          {score}
                        </span>{" "}
                        of 10
                      </p>
                    </div>
                    <div className="relative mt-3">
                      <Progress value={drawn ? score * 10 : 0} aria-label={`${q.topic}: ${score} of 10. ${peers.label} ${median}.`} className={`${BAR} [&_[data-slot=progress-indicator]]:bg-white/80 [&_[data-slot=progress-indicator]]:duration-500 [&_[data-slot=progress-indicator]]:ease-out motion-reduce:[&_[data-slot=progress-indicator]]:transition-none`} />
                      <span className="absolute -top-1 h-3 w-0.5 -translate-x-1/2 rounded-full bg-brand" style={{ left: `${median * 10}%` }} aria-hidden="true" />
                    </div>
                  </div>
                  <p className="text-[15px] leading-relaxed text-[#c9cfda]">
                    <span className="text-white tabular-nums" data-testid="index-rating-gap">
                      {gap === 0 ? "Level with" : `${f1(Math.abs(gap)).replace(/\.0$/, "")} ${gap > 0 ? "above" : "below"}`}
                    </span>{" "}
                    the {peers.where} median of <span className="tabular-nums">{median}</span>.<span className="block text-[13px] text-muted-foreground">Ciridae's name for this factor: {q.indexName}.</span>
                  </p>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-[13px] text-muted-foreground tabular-nums">
            {g.label} of {f1(g.total)} is the average of these {g.count} ratings, times ten.
          </p>
        </div>
      ))}
      <p className="mt-8 max-w-[72ch] text-[13px] leading-relaxed text-muted-foreground">
        <span className="mr-2 inline-block h-3 w-0.5 rounded-full bg-brand align-[-2px]" aria-hidden="true" />
        {peers.label} of each rating, across {peers.n.toLocaleString("en-US")} scored companies. The ratings are Ciridae's, each a whole number out of 10. Ciridae explains every one of them for {name} in its own write-up, which is not repeated here.{" "}
        <a href={SOURCE.company(slug)} target="_blank" rel="noopener noreferrer" data-testid="ratings-source" className={`${LINK} inline-flex items-center gap-1`}>
          Read Ciridae's reasoning
          <ArrowUpRightIcon className="size-3.5" />
        </a>
      </p>
    </div>
  )
}

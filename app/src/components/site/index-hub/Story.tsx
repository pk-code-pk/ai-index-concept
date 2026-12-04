import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowRightIcon } from "lucide-react"
import { int } from "@/components/site"
import { QuadrantMap, cellsOfStats, type MapSpot } from "@/components/site/chart/QuadrantMap"
import { QUAD_COLOR } from "@/components/site/chart/quadrants"
import { quadrantOf, type Quadrant, type SiteStats } from "@/lib/site-data"
import { cn } from "@/lib/utils"

type Step = { key: string; title: string; body: string; spot: MapSpot | null; swatches?: Quadrant[] }

const HIGH = 70

/**
 * The index read aloud by its own map. The map stays pinned while six short statements scroll past, and each one
 * lights the part of the field it is about: everything, the medians, the lopsided majority, the Stars, the Cooked
 * and the companies above one AI score. Every number is counted from the data. The step in the middle of the
 * screen is the active one, so it works the same by wheel, touch, keyboard scrolling or tabbing to a statement.
 */
export function Story({ stats, onOpen }: { stats: SiteStats | null; onOpen: (tab: "sectors" | "explorer") => void }) {
  const [active, setActive] = useState(0)
  const list = useRef<HTMLOListElement>(null)
  const cells = useMemo(() => (stats ? cellsOfStats(stats.cells) : null), [stats])

  const steps = useMemo<Step[]>(() => {
    if (!stats) return []
    const med = { medD: stats.medD, medO: stats.medO }
    const is = (...qs: Quadrant[]) => (d: number, o: number) => qs.includes(quadrantOf(d, o, med))
    const [star, fortress, hail, cooked] = stats.quad
    const pct = (n: number) => Math.round((n / stats.scored) * 100)
    const high = stats.cells.reduce((n, [d, o, count]) => (d * o >= HIGH * HIGH ? n + count : n), 0)
    return [
      { key: "all", title: `${int(stats.scored)} companies, two scores each`, body: "Every scored company has a place on this map: durability from left to right, opportunity from bottom to top. A larger dot is a position more companies share.", spot: null },
      { key: "medians", title: `The middle company scores ${stats.medD} and ${stats.medO}`, body: `Half the index sits at ${stats.medD} or higher on durability, and half at ${stats.medO} or higher on opportunity. Those two medians cut the map into four groups.`, spot: { key: "medians", lines: true } },
      { key: "lopsided", title: `${pct(fortress + hail)}% are strong on one score only`, body: `${int(fortress)} are Fortresses: durable, with less left to gain. ${int(hail)} are Hail Marys: large upside on a weaker footing. In this index the two scores tend to pull apart.`, spot: { key: "lopsided", lit: is("Fortress", "Hail Mary") }, swatches: ["Fortress", "Hail Mary"] },
      { key: "star", title: `${int(star)} are strong on both`, body: `Stars sit at or above both medians. They are ${pct(star)}% of the index: durable businesses that still have upside to take.`, spot: { key: "star", lit: is("Star") }, swatches: ["Star"] },
      { key: "cooked", title: `${int(cooked)} are below both`, body: `The Cooked group is the smallest, ${pct(cooked)}% of the index: a weaker footing and less upside than the middle company on each score.`, spot: { key: "cooked", lit: is("Cooked") }, swatches: ["Cooked"] },
      { key: "curve", title: `${int(high)} reach an AI score of ${HIGH}`, body: `The AI score is the geometric mean of the two scores, so a high one needs both. Every company on or above this curve scores ${HIGH} or more. One strong score cannot carry a weak one over it.`, spot: { key: "curve", lit: (d, o) => d * o >= HIGH * HIGH, curve: HIGH } },
    ]
  }, [stats])

  // the statement crossing the reading line is the active one (the middle of the screen, lower on a phone where the map is pinned above)
  useEffect(() => {
    const el = list.current
    if (!el || !steps.length || typeof IntersectionObserver === "undefined") return
    const phone = matchMedia("(max-width: 1023px)").matches
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step))
      },
      { rootMargin: phone ? "-70% 0px -29% 0px" : "-50% 0px -49% 0px" },
    )
    for (const li of el.children) io.observe(li)
    return () => io.disconnect()
  }, [steps.length])

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-x-20" data-testid="story" data-step={steps[active]?.key ?? ""}>
      <div className="sticky top-[104px] z-10 -mx-4 self-start border-b border-[var(--hairline)] bg-black px-4 pt-4 pb-2 lg:top-[136px] lg:mx-0 lg:border-b-0 lg:px-0 lg:pt-0 lg:pb-0">
        <QuadrantMap cells={cells} medD={stats?.medD ?? 66} medO={stats?.medO ?? 52.5} counts={stats?.quad ?? null} spot={steps[active]?.spot ?? null} legend={false} plotClassName="h-[270px] sm:h-[340px] lg:h-[460px]" testId="story-map" />
      </div>
      <ol ref={list} className="lg:pb-[12vh]">
        {steps.map((s, i) => (
          <li
            key={s.key}
            data-step={i}
            tabIndex={0}
            onFocus={() => setActive(i)}
            aria-current={i === active ? "step" : undefined}
            className={cn("flex min-h-[46svh] flex-col justify-center rounded-lg py-8 outline-none transition-opacity duration-300 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none lg:min-h-[44vh]", i === active ? "opacity-100" : "opacity-35")}
            data-testid={`story-step-${s.key}`}
          >
            <h3 className="max-w-[18ch] text-[26px] leading-[1.08] font-medium tracking-[-0.03em] text-balance tabular-nums sm:text-[34px]">{s.title}</h3>
            <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-pretty text-[#aab1bf] tabular-nums">{s.body}</p>
            {s.swatches && (
              <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-[#c9cfda]">
                {s.swatches.map((q) => (
                  <span key={q} className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-2 rounded-full" style={{ background: QUAD_COLOR[q] }} />
                    {q}
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
        {steps.length > 0 && (
          <li data-step={steps.length - 1} className="flex flex-col gap-3 pt-2 pb-10 sm:flex-row sm:gap-8" data-testid="story-next">
            {(
              [
                ["sectors", "Rank the 27 sectors"],
                ["explorer", "Explore and download the data"],
              ] as const
            ).map(([tab, label]) => (
              <button key={tab} type="button" onClick={() => onOpen(tab)} data-testid={`story-open-${tab}`} className="press inline-flex cursor-pointer items-center gap-1.5 self-start rounded-sm text-[15px] text-white outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
                {label}
                <ArrowRightIcon className="size-4" />
              </button>
            ))}
          </li>
        )}
      </ol>
    </div>
  )
}

import NumberFlow from "@number-flow/react"
import { QUAD_COLOR, QUAD_READING, QUAD_RULE, quadShares } from "@/components/site/chart/quadrants"
import { QUADRANTS, type QuadCounts, type Quadrant } from "@/lib/site-data"
import { cn } from "@/lib/utils"

/**
 * The four quadrant counts as one row that is also the colour key and a filter: press a quadrant to keep only its
 * companies, press it again to bring the rest back. Counts are for the set in view. Pass onChange to make it a filter.
 */
export function QuadrantFilter({ counts, value, onChange, swatches = true, className }: { counts: QuadCounts | null; value?: Quadrant; onChange?: (next: Quadrant | undefined) => void; /** Show the map colour beside each name. Turn off when the map is not coloured by quadrant. */ swatches?: boolean; className?: string }) {
  const shares = counts ? quadShares(counts) : null
  return (
    <ul className={cn("grid grid-cols-2 border-y border-[var(--hairline)] sm:grid-cols-4", className)} data-testid="quadrant-filter">
      {QUADRANTS.map((q, i) => {
        const on = value === q
        const body = (
          <>
            <span className="flex items-center gap-2 text-sm text-[#c9cfda]">
              {swatches && <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: QUAD_COLOR[q] }} />}
              <span className={cn("font-medium", on || !value ? "text-white" : "text-[#c9cfda]")}>{q}</span>
            </span>
            <span className="mt-2.5 flex items-baseline gap-2">
              <span className="font-heading text-[28px] leading-none font-medium tracking-[-0.03em] text-white tabular-nums sm:text-[32px]" data-testid={`quad-count-${i}`} data-value={counts ? counts[i] : undefined}>
                {counts ? <NumberFlow value={counts[i]} /> : <span className="inline-block h-[0.8em] w-14 animate-pulse rounded-md bg-white/[0.07]" aria-label="Loading" />}
              </span>
              {shares && <span className="text-[13px] text-muted-foreground tabular-nums">{Math.round(shares[i])}%</span>}
            </span>
            <span className="mt-1.5 block text-[13px] leading-snug text-muted-foreground max-sm:hidden">{QUAD_READING[q]}</span>
          </>
        )
        const cell = cn("block h-full w-full px-4 py-4 text-left sm:px-6 sm:py-5", !on && value && "opacity-55")
        return (
          <li key={q} className={cn("min-w-0", i % 2 === 1 && "border-l border-[var(--hairline)]", i === 2 && "sm:border-l sm:border-[var(--hairline)]", i >= 2 && "max-sm:border-t max-sm:border-[var(--hairline)]")}>
            {onChange ? (
              <button
                type="button"
                aria-pressed={on}
                title={QUAD_RULE[q]}
                onClick={() => onChange(on ? undefined : q)}
                data-testid={`quad-${i}`}
                className={cn(cell, "press cursor-pointer outline-none hover:bg-white/[0.04] hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", on && "bg-white/[0.06]")}
              >
                {body}
              </button>
            ) : (
              <div className={cell}>{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

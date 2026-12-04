import NumberFlow from "@number-flow/react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { QUADRANTS, type QuadCounts, type Quadrant } from "@/lib/site-data"
import { cn } from "@/lib/utils"
import { QUAD_MEANING, QUAD_SLUG, quadFromSlug } from "@/components/site/companies/quad"

type Props = {
  value: Quadrant | undefined
  /** Rows in each quadrant under the other filters, in QUADRANTS order. null while loading. */
  counts: QuadCounts | null
  /** Every row under the other filters, scored or not. */
  total: number | null
  onChange: (next: Quadrant | undefined) => void
  className?: string
}

const ITEM =
  "relative h-11 min-w-0 gap-2 rounded-none bg-transparent px-0! text-sm font-normal text-muted-foreground hover:bg-transparent hover:text-white aria-pressed:bg-transparent aria-pressed:text-white " +
  "after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-white after:opacity-0 after:transition-opacity after:duration-150 aria-pressed:after:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"

/**
 * The quadrant filter, written as a row of counts: it filters the table and says how the current view splits
 * across the four quadrants at the same time. Counts show from 640px up; on phones the names alone fit one line.
 */
export function QuadFilter({ value, counts, total, onChange, className }: Props) {
  const current = value ? QUAD_SLUG[value] : "all"
  // counts roll to their new value when a filter changes, so it is plain which quadrants a filter took rows from
  const n = (x: number | null | undefined) => (x == null ? "" : <NumberFlow value={x} />)
  return (
    <ToggleGroup
      aria-label="Quadrant"
      value={[current]}
      onValueChange={(next) => {
        const picked = next[0] as string | undefined
        // pressing the active item again keeps it: one of the five is always on
        if (picked) onChange(quadFromSlug(picked))
      }}
      spacing={0}
      className={cn("w-auto min-w-0 gap-[18px] rounded-none sm:gap-7", className)}
      data-testid="quad-filter"
    >
      <ToggleGroupItem value="all" className={ITEM} data-testid="quad-all">
        All
        <span className="hidden text-[13px] text-muted-foreground tabular-nums sm:inline">{n(total)}</span>
      </ToggleGroupItem>
      {QUADRANTS.map((q, i) => (
        <ToggleGroupItem key={q} value={QUAD_SLUG[q]} title={QUAD_MEANING[q]} className={ITEM} data-testid={`quad-${QUAD_SLUG[q]}`}>
          {q}
          <span className="hidden text-[13px] text-muted-foreground tabular-nums sm:inline">{n(counts?.[i])}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

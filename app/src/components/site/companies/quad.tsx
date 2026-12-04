import { QUADRANTS, type Quadrant } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// Quadrant identity for tables and filters. The mark is a two by two grid with the company's corner lit:
// durability runs left to right, opportunity bottom to top, the same way round as the chart. It never stands
// alone: the name always sits next to it.

/** The value of the `quad` query key for each quadrant. */
export const QUAD_SLUG: Record<Quadrant, string> = { Star: "star", Fortress: "fortress", "Hail Mary": "hail-mary", Cooked: "cooked" }
export const quadFromSlug = (slug: string | undefined): Quadrant | undefined => QUADRANTS.find((q) => QUAD_SLUG[q] === slug)

/** One line on what each quadrant means, in our words. Medians are the index medians of durability and opportunity. */
export const QUAD_MEANING: Record<Quadrant, string> = {
  Star: "At or above the median on both durability and opportunity",
  Fortress: "Durable, with less AI upside than the median company",
  "Hail Mary": "More AI upside than the median, on a less durable position",
  Cooked: "Below the median on both durability and opportunity",
}

const CORNER: Record<Quadrant, number> = { "Hail Mary": 0, Star: 1, Cooked: 2, Fortress: 3 }

export function QuadMark({ quadrant, className }: { quadrant: Quadrant; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("grid size-[11px] shrink-0 grid-cols-2 gap-px", className)}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={cn("rounded-[1px]", i === CORNER[quadrant] ? "bg-white" : "bg-white/[0.22]")} />
      ))}
    </span>
  )
}

/** Mark and name together, for a table cell. */
export function QuadLabel({ quadrant, className }: { quadrant: Quadrant; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 whitespace-nowrap", className)} title={QUAD_MEANING[quadrant]}>
      <QuadMark quadrant={quadrant} />
      {quadrant}
    </span>
  )
}

import { QUADRANTS, type QuadCounts, type Quadrant } from "@/lib/site-data"

// Quadrant identity for the index pages: the query value, the mark colour and a one-line reading in our own words.
// Colours were checked as a set for colour-blind separation on black (all pairs). Cooked is a deliberate neutral.
// Marks wear these colours; text never does, and every use sits next to the quadrant's name.

export const QUAD_SLUG: Record<Quadrant, string> = { Star: "star", Fortress: "fortress", "Hail Mary": "hail-mary", Cooked: "cooked" }
export const QUAD_COLOR: Record<Quadrant, string> = { Star: "#4d8dff", Fortress: "#22a67a", "Hail Mary": "#d95926", Cooked: "#6f7786" }
export const QUAD_READING: Record<Quadrant, string> = {
  Star: "Durable, with upside still to take",
  Fortress: "Durable, with less left to gain",
  "Hail Mary": "Large upside on a weaker footing",
  Cooked: "Weaker footing and less upside",
}
/** Where the quadrant sits against the two medians, for captions and screen readers. */
export const QUAD_RULE: Record<Quadrant, string> = {
  Star: "At or above both medians",
  Fortress: "Durability at or above its median, opportunity below",
  "Hail Mary": "Opportunity at or above its median, durability below",
  Cooked: "Below both medians",
}

/** "hail-mary" to "Hail Mary". Undefined for anything else, so a bad link falls back to no filter. */
export const quadFromSlug = (slug: string | undefined): Quadrant | undefined => QUADRANTS.find((q) => QUAD_SLUG[q] === slug)

/** Shares of a quadrant split, in percent, same order as QUADRANTS. All zero for an empty set. */
export function quadShares(quad: QuadCounts): [number, number, number, number] {
  const total = quad[0] + quad[1] + quad[2] + quad[3]
  return total ? (quad.map((n) => (n / total) * 100) as [number, number, number, number]) : [0, 0, 0, 0]
}

/** 1 to "1st", 22 to "22nd". */
export function ordinal(n: number): string {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) return `${n}th`
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`
}

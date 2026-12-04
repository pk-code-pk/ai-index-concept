import type { Quadrant } from "@/lib/site-data"

// Colours for the report figures. Quadrant hues are checked as a set for colour-blind separation on the black
// page (blue, aqua, amber, magenta, in stacking order). Every use also carries a text label or a legend.
export const QUAD_COLOR: Record<Quadrant, string> = {
  Star: "#4d8dff",
  Fortress: "#199e70",
  "Hail Mary": "#c98500",
  Cooked: "#d55181",
}

/** One hue, pale to full, for the five opportunity quintiles (lowest to highest). */
export const QUINTILE_COLOR = ["#eef3ff", "#c3d5fb", "#9bbaf8", "#74a3fb", "#4d8dff"]

/** The three business kinds in the portfolio strips. "Other" is a neutral, not a fourth hue. */
export const KIND_COLOR: Record<string, string> = { software: "#4d8dff", services: "#c98500", other: "#6f7785" }
export const KIND_LABEL: Record<string, string> = { software: "Software", services: "White-collar services", other: "Everything else" }

export const AXIS = { fill: "#8d95a5", fontSize: 12 }
export const GRID = "rgba(255,255,255,0.06)"
export const RULE = "rgba(255,255,255,0.32)"
export const MARK = "#d5dae3"

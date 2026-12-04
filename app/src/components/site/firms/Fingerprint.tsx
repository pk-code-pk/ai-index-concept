import { f1 } from "@/components/site"
import { cn } from "@/lib/utils"

/** The SVG path for a set of scores: one vertical tick per company, x is the AI score on a 0 to 100 line. */
export function fingerprintPath(scores: number[]): string {
  let d = ""
  for (const s of scores) d += `M${s.toFixed(1)} 0V10`
  return d
}

type Props = {
  /** From fingerprintPath(). Empty while the company rows load: the line, the average and the reference still draw. */
  path: string
  count: number
  avg: number
  min: number | null
  max: number | null
  /** Drawn as a hairline through the full height, for example the index median. */
  reference: { value: number; label: string }
  name: string
  className?: string
}

/**
 * A portfolio fingerprint: every holding as a tick on the 0 to 100 AI score line, the firm average as a dot and
 * the index median as a hairline. All rows share the scale, so the median reads as one line down the column and
 * 161 portfolios can be compared by shape: tight or spread, left or right of the median, where the clusters are.
 */
export function Fingerprint({ path, count, avg, min, max, reference, name, className }: Props) {
  const text = `${name}: ${count} ${count === 1 ? "company" : "companies"}${min !== null && max !== null ? `, AI scores from ${f1(min)} to ${f1(max)}` : ""}, average ${f1(avg)}. ${reference.label} ${reference.value}.`
  return (
    <span role="img" aria-label={text} title={text} className={cn("relative block h-full min-h-4 w-full", className)} data-testid="fingerprint">
      <span className="absolute inset-x-0 top-1/2 h-px bg-white/[0.07]" />
      <span className="absolute inset-y-0 w-px bg-white/[0.26]" style={{ left: `${reference.value}%` }} />
      {path && (
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 top-1/2 h-3 w-full -translate-y-1/2 overflow-visible">
          <path d={path} fill="none" stroke="#ffffff" strokeOpacity={count > 120 ? 0.3 : 0.42} strokeWidth={1} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <span className="absolute top-1/2 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ring-2 ring-black" style={{ left: `${avg}%` }} />
    </span>
  )
}

/** The key for a column of fingerprints. */
export function FingerprintLegend({ reference, className }: { reference: { value: number; label: string }; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13px] text-muted-foreground tabular-nums", className)} data-testid="fingerprint-legend">
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-3 w-px bg-white/50" />
        One company
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="size-[7px] rounded-full bg-white" />
        Firm average
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="h-4 w-px bg-white/[0.32]" />
        {reference.label} {reference.value}
      </span>
    </p>
  )
}

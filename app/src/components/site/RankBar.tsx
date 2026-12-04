import type { ReactNode } from "react"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

type Props = {
  label: ReactNode
  /** Plain text of the label for screen readers when `label` is not a string. */
  name?: string
  value: number
  /** Scale maximum. Default 100. */
  max?: number
  /** A mark on the track, for example the index median: { value: 54.5, label: "Index median" }. */
  reference?: { value: number; label: string }
  /** Text shown for the value. Default is one decimal. */
  valueText?: string
  /** Position in the ranking, shown before the label. */
  rank?: number
  /** Small text under the label, for example "1,082 companies". */
  note?: ReactNode
  /** Makes the whole row a link (a drill-down). */
  href?: string
  /** Draws the bar in the accent colour, for the row the page is about. */
  highlight?: boolean
  testId?: string
  className?: string
}

/**
 * One row of a ranking: label, a thin bar for the value and a tick for a reference such as the index median.
 * Put rows in an <ol> or <ul>. The reference label is read out, so the bar is never colour alone.
 */
export function RankBar({ label, name, value, max = 100, reference, valueText, rank, note, href, highlight, testId, className }: Props) {
  const text = valueText ?? value.toFixed(1)
  const pct = (x: number) => `${Math.max(0, Math.min(100, (x / max) * 100))}%`
  const plain = name ?? (typeof label === "string" ? label : "")
  const body = (
    <>
      <span className="flex min-w-0 items-baseline gap-3">
        {rank !== undefined && <span className="w-6 shrink-0 text-right text-[13px] text-muted-foreground tabular-nums">{rank}</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] text-white">{label}</span>
          {note && <span className="mt-0.5 block truncate text-[13px] text-muted-foreground tabular-nums">{note}</span>}
        </span>
        <span className="shrink-0 text-[15px] font-medium text-white tabular-nums" data-testid={testId ? `${testId}-value` : undefined}>
          {text}
        </span>
      </span>
      <span className={cn("relative mt-2.5 block", rank !== undefined && "ml-9")}>
        <Progress
          value={Math.max(0, Math.min(max, value))}
          max={max}
          aria-label={`${plain} ${text}${reference ? `, ${reference.label} ${reference.value}` : ""}`}
          className={cn("[&_[data-slot=progress-track]]:h-1 [&_[data-slot=progress-track]]:bg-white/10", highlight ? "[&_[data-slot=progress-indicator]]:bg-brand" : "[&_[data-slot=progress-indicator]]:bg-white")}
        />
        {reference && <span aria-hidden="true" title={`${reference.label} ${reference.value}`} className="absolute -top-1 h-3 w-px bg-[#8d95a5]" style={{ left: pct(reference.value) }} />}
      </span>
    </>
  )
  const box = cn("block w-full py-3", className)
  return href ? (
    <a href={href} data-testid={testId} className={cn(box, "press -mx-3 w-[calc(100%+1.5rem)] rounded-lg px-3 outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring")}>
      {body}
    </a>
  ) : (
    <div data-testid={testId} className={box}>
      {body}
    </div>
  )
}

/** The line that explains the tick, shown once above or below a list of RankBars. */
export function RankLegend({ label, value, className }: { label: string; value: number | string; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 text-[13px] text-muted-foreground tabular-nums", className)}>
      <span aria-hidden="true" className="h-3 w-px bg-[#8d95a5]" />
      {label} {value}
    </p>
  )
}

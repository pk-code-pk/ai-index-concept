import NumberFlow from "@number-flow/react"
import { money } from "@/lib/estimator"
import { cn } from "@/lib/utils"

// Every figure that can change is drawn with NumberFlow, so digits roll to the new value instead of
// snapping. data-value always carries the final formatted text for tests and for copy and paste.
type Props = { value: number; digits?: number; prefix?: string; suffix?: string; testId?: string; className?: string }

export function Num({ value, digits = 1, prefix, suffix, testId, className }: Props) {
  const safe = Number.isFinite(value) ? value : 0
  return (
    <span data-testid={testId} data-value={`${prefix ?? ""}${safe.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}${suffix ?? ""}`} className={cn("tabular-nums", className)}>
      <NumberFlow value={safe} locales="en-US" prefix={prefix} suffix={suffix} format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }} willChange />
    </span>
  )
}

// Same scale rules as money(): $1.23B, $12.3M, $123M, $45K.
export function Money({ value, testId, className }: { value: number; testId?: string; className?: string }) {
  const a = Math.abs(value)
  const [div, digits, suffix] = a >= 1e9 ? [1e9, a >= 1e10 ? 1 : 2, "B"] : a >= 1e6 ? [1e6, a >= 1e8 ? 0 : 1, "M"] : a >= 1e3 ? [1e3, 0, "K"] : [1, 0, ""]
  return (
    <span data-testid={testId} data-value={money(value)} className={cn("tabular-nums", className)}>
      <NumberFlow value={Number((value / (div as number)).toFixed(digits as number))} prefix={value < 0 ? "-$" : "$"} suffix={suffix as string} format={{ minimumFractionDigits: digits as number, maximumFractionDigits: digits as number, useGrouping: false, signDisplay: "never" }} willChange />
    </span>
  )
}

// A low-to-high range of the same kind of figure.
export function Span({ range, kind, testId }: { range: { min: number; max: number } | null; kind: "score" | "money" | "percent" | "days"; testId?: string }) {
  if (!range) return <span data-testid={testId} data-value="Not reported">Not reported</span>
  const text = (x: number) => (kind === "money" ? money(x) : kind === "percent" ? `${(x * 100).toFixed(1)}%` : kind === "days" ? x.toFixed(0) : x.toFixed(1))
  const one = (x: number) => (kind === "money" ? <Money value={x} /> : kind === "percent" ? <Num value={x * 100} suffix="%" /> : <Num value={x} digits={kind === "days" ? 0 : 1} />)
  const same = range.min === range.max
  return (
    <span data-testid={testId} data-value={same ? text(range.min) : `${text(range.min)} to ${text(range.max)}`} className="tabular-nums">
      {one(range.min)}
      {!same && <> to {one(range.max)}</>}
    </span>
  )
}

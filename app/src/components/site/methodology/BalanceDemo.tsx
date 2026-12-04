import { useState } from "react"
import NumberFlow from "@number-flow/react"
import { Slider } from "@/components/ui/slider"

// Why a square root of the product and not a plain average: move points from one score to the other and the
// average never changes, while the AI score falls the further the two drift apart.

const MID = 55
const REACH = 40
const ONE = { minimumFractionDigits: 1, maximumFractionDigits: 1 }

function Bar({ label, value, accent, testId }: { label: string; value: number; accent?: boolean; testId?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,132px)_minmax(0,1fr)_3.25rem] items-center gap-3 sm:grid-cols-[156px_minmax(0,1fr)_3.5rem] sm:gap-4">
      <span className="truncate text-sm text-[#c9cfda]">{label}</span>
      <span className="relative h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        <span className={`absolute inset-0 origin-left rounded-full motion-reduce:transition-none! ${accent ? "bg-brand" : "bg-white"}`} style={{ transform: `scaleX(${value / 100})`, transition: "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)" }} />
      </span>
      <NumberFlow value={value} format={ONE} className="text-right text-[15px] font-medium text-white tabular-nums" data-testid={testId} />
    </div>
  )
}

export function BalanceDemo() {
  const [shift, setShift] = useState(25)
  const d = MID + shift
  const o = MID - shift
  const score = Math.sqrt(d * o)
  const lost = MID - score
  return (
    <div className="rounded-xl border border-[var(--line)] p-5 sm:p-6" data-testid="balance-demo" data-score={score.toFixed(1)}>
      <div className="flex items-baseline justify-between gap-4">
        <p id="balance-label" className="text-[15px] font-medium text-white">
          Move points from one score to the other
        </p>
      </div>
      <Slider className="mt-5 [&_[data-slot=slider-range]]:bg-transparent" min={-REACH} max={REACH} step={1} value={[shift]} onValueChange={(v) => setShift(Array.isArray(v) ? v[0] : v)} aria-labelledby="balance-label" aria-valuetext={`Durability ${d}, opportunity ${o}`} />
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>More opportunity</span>
        <span>Even</span>
        <span>More durability</span>
      </div>
      <div className="mt-6 space-y-3.5">
        <Bar label="Durability" value={d} />
        <Bar label="Opportunity" value={o} />
        <div className="border-t border-[var(--hairline)]" />
        <Bar label="Plain average" value={MID} testId="balance-average" />
        <Bar label="AI score" value={score} accent testId="balance-score" />
      </div>
      <p className="mt-5 text-sm leading-relaxed text-muted-foreground tabular-nums" aria-live="polite">
        {Math.abs(shift) < 1 ? "Evenly matched, the AI score equals the average." : `The average is still ${MID}. The gap between the two scores costs ${lost.toFixed(1)} points.`}
      </p>
    </div>
  )
}

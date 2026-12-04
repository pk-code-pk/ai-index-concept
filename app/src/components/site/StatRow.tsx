import type { ReactNode } from "react"
import NumberFlow, { type Format } from "@number-flow/react"
import { cn } from "@/lib/utils"

export type Stat = {
  label: string
  /** A number rolls in with NumberFlow. A string (a name, "n/a") is shown as is. null shows a placeholder while data loads. */
  value: number | string | null
  /** Decimal places for a number. Default 0. */
  digits?: number
  prefix?: string
  suffix?: string
  /** One short line under the label, for example "of 5,976 listed". */
  note?: ReactNode
  href?: string
  testId?: string
}

const COLS = ["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-4"]

/**
 * Up to four headline figures in one row, divided by hairlines (no cards). Two columns on phones.
 * A fifth item is ignored: pick the four that matter.
 */
export function StatRow({ items, className }: { items: Stat[]; className?: string }) {
  const shown = items.slice(0, 4)
  if (import.meta.env.DEV && items.length > 4) console.warn("StatRow shows at most 4 figures")
  return (
    <ul className={cn("grid grid-cols-2 gap-y-8 border-y border-[var(--hairline)] py-7 sm:py-8", COLS[shown.length], className)} data-testid="stat-row" data-slot="stat-row">
      {shown.map((s, i) => {
        const format: Format = { minimumFractionDigits: s.digits ?? 0, maximumFractionDigits: s.digits ?? 0 }
        const text = typeof s.value === "number" ? `${s.prefix ?? ""}${s.value.toLocaleString("en-US", format)}${s.suffix ?? ""}` : (s.value ?? "")
        const body = (
          <>
            <span className="block font-heading text-[34px] leading-none font-medium tracking-[-0.035em] text-white tabular-nums sm:text-[44px]" data-testid={s.testId} data-value={text}>
              {typeof s.value === "number" ? (
                <NumberFlow value={s.value} prefix={s.prefix} suffix={s.suffix} format={format} willChange />
              ) : s.value === null ? (
                <span className="inline-block h-[0.8em] w-20 animate-pulse rounded-md bg-white/[0.07]" aria-label="Loading" />
              ) : (
                <span className="block truncate text-[26px] leading-[34px] sm:text-[32px] sm:leading-[44px]">{s.value}</span>
              )}
            </span>
            <span className="mt-1.5 block text-sm text-[#c9cfda]">{s.label}</span>
            {s.note && <span className="mt-0.5 block text-[13px] text-muted-foreground tabular-nums">{s.note}</span>}
          </>
        )
        return (
          <li key={s.label} className={cn("min-w-0 sm:px-6 sm:first:pl-0", i % 2 === 1 && "max-sm:pl-5", i > 0 && "sm:border-l sm:border-[var(--hairline)]")}>
            {s.href ? (
              <a href={s.href} className="press -m-2 block rounded-lg p-2 outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring">
                {body}
              </a>
            ) : (
              body
            )}
          </li>
        )
      })}
    </ul>
  )
}

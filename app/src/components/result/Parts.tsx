import { useEffect, useState, type ReactNode } from "react"
import { ArrowRightIcon, InfoIcon } from "lucide-react"
import { Num } from "@/components/Num"
import { Reveal } from "@/components/Reveal"
import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { Progress } from "@/components/ui/progress"
import { Popover } from "@base-ui/react/popover"
import { cn } from "@/lib/utils"

export const f1 = (x: number) => x.toFixed(1)
export const LINK = "rounded-sm text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring"
export const BAR = "[&_[data-slot=progress-track]]:h-1 [&_[data-slot=progress-track]]:bg-white/10"

export function Section({ id, title, lead, children }: { id: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-32 border-t border-[var(--hairline)] py-16 sm:py-24 md:scroll-mt-20">
      <Reveal>
        <h2 id={`${id}-title`} className="max-w-[22ch] text-[30px] leading-[1.06] font-medium tracking-[-0.03em] sm:text-[44px]">
          {title}
        </h2>
      </Reveal>
      {lead && (
        <Reveal delay={60}>
          <p className="mt-5 max-w-[62ch] text-base leading-relaxed text-muted-foreground">{lead}</p>
        </Reveal>
      )}
      <Reveal delay={120} className="mt-10">
        {children}
      </Reveal>
    </section>
  )
}

// A short explanation behind an info mark. A popover, not a tooltip, so it opens on tap and on Enter as
// well as on hover: a tooltip cannot be reached on a phone.
export function Hint({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Popover.Root>
      <Popover.Trigger openOnHover delay={150} closeDelay={80} aria-label={label} data-testid="hint" className="relative rounded-full text-muted-foreground outline-none after:absolute after:-inset-2.5 hover:text-white focus-visible:ring-2 focus-visible:ring-ring data-popup-open:text-white">
        <InfoIcon className="size-3.5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" sideOffset={8} collisionPadding={12} className="isolate z-50">
          <Popover.Popup data-testid="hint-popup" className="max-w-64 origin-(--transform-origin) rounded-md bg-foreground px-3 py-2 text-[13px] leading-snug font-normal text-background shadow-lg outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

// One score against the index median: name and value on a line, the bar with the median marked, then the gap in words.
export function Meter({ label, hint, value, median, testId, source }: { label: string; hint: string; value: number; median: number; testId: string; source?: string }) {
  const gap = value - median
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className="flex items-center gap-1.5 text-[17px] font-medium text-white">
          {label}
          <Hint label={`What ${label.toLowerCase()} means`}>{hint}</Hint>
        </p>
        <Num value={value} testId={testId} className="text-[28px] leading-none font-medium tracking-[-0.03em]" />
      </div>
      <div className="relative mt-3">
        <Progress value={value} aria-label={`${label} ${f1(value)} of 100`} className={`${BAR} [&_[data-slot=progress-indicator]]:bg-white`} />
        <span className="absolute -top-1 h-3 w-0.5 -translate-x-1/2 rounded-full bg-brand" style={{ left: `${median}%` }} aria-hidden="true" />
      </div>
      {/* the caption opens with the same mark, so the tick on the bar is labelled */}
      <p className="mt-2.5 text-[13px] text-muted-foreground tabular-nums">
        <span className="mr-2 inline-block h-3 w-0.5 rounded-full bg-brand align-[-2px]" aria-hidden="true" />
        Index median {median}, {gap === 0 ? "level with it" : `${f1(Math.abs(gap))} ${gap > 0 ? "above" : "below"} it`}
        {source && (
          <>
            . <span className="text-[#c9cfda]" data-testid={`${testId}-source`}>{source}</span>
          </>
        )}
      </p>
    </div>
  )
}

// Figures as a ledger: label on the left, value on the right, one hairline per row.
export type LedgerRow = { label: string; value: ReactNode; note?: ReactNode; testId?: string } // pass a Num or Money as value and it carries its own test id
// flush: no hairline under the last row, for a ledger that is followed by something with its own top hairline
export function Ledger({ rows, className, flush }: { rows: LedgerRow[]; className?: string; flush?: boolean }) {
  return (
    <dl className={className}>
      {rows.map((r) => (
        <div key={r.label} className={cn("flex items-baseline justify-between gap-6 border-b border-white/[0.08] py-3.5", flush && "last:border-b-0")}>
          <dt className="min-w-0 text-sm text-[#c9cfda]">
            {r.label}
            {r.note && <span className="mt-0.5 block text-[13px] text-muted-foreground tabular-nums">{r.note}</span>}
          </dt>
          <dd className="shrink-0 text-[17px] font-medium text-white tabular-nums" data-testid={typeof r.value === "string" ? r.testId : undefined}>
            {r.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function ListRow({ title, sub, value, onOpen, testId }: { title: string; sub: ReactNode; value?: ReactNode; onOpen: () => void; testId: string }) {
  return (
    <li>
      <button type="button" onClick={onOpen} data-testid={testId} className="press group flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left outline-none hover:bg-white/[0.05] focus-visible:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-ring active:bg-white/[0.07]">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-white">{title}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{sub}</span>
        </span>
        {value !== undefined && <span className="shrink-0 text-right text-[15px] font-medium text-white tabular-nums">{value}</span>}
        <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
      </button>
    </li>
  )
}

export function ScoreRing({ score }: { score: number }) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score))
    return () => cancelAnimationFrame(id)
  }, [score])
  return (
    <AnimatedCircularProgressBar value={shown} gaugePrimaryColor="var(--brand)" gaugeSecondaryColor="rgba(255,255,255,0.12)" className="size-[220px] sm:size-[260px]">
      <span className="flex flex-col items-center" aria-label={`AI score ${f1(score)} out of 100`}>
        <Num value={shown} testId="result-score" className="font-heading text-[64px] leading-none font-medium tracking-[-0.045em] text-white sm:text-[76px]" />
        <span className="mt-2 text-sm font-normal text-muted-foreground">AI score, out of 100</span>
      </span>
    </AnimatedCircularProgressBar>
  )
}

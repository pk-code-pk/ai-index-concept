import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * A titled block inside a page. `id` makes it a scroll target for in-page tabs and chapter navs
 * (it clears the sticky header). One optional action sits on the right of the title.
 */
export function Section({ id, title, lede, action, children, className }: { id?: string; title: ReactNode; lede?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={cn("scroll-mt-20 border-t border-[var(--hairline)] py-10 sm:py-14 [[data-slot=stat-row]+&]:border-t-0", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        <div className="min-w-0">
          <h2 id={id ? `${id}-title` : undefined} className="text-[24px] leading-[1.1] font-medium tracking-[-0.025em] sm:text-[30px]">
            {title}
          </h2>
          {lede && <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-pretty text-muted-foreground sm:text-base">{lede}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="mt-8">{children}</div>
    </section>
  )
}

/**
 * A numbered figure: "Figure 2.1" and a bold title above the chart, one caption line and an optional note under it.
 * Charts in the hub and in the essay both use it, so numbering and captions look the same everywhere.
 */
export function Figure({ number, title, caption, note, children, className }: { number?: string; title: ReactNode; caption?: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <figure className={cn("min-w-0", className)} data-testid={number ? `figure-${number}` : undefined}>
      <figcaption className="mb-5">
        <p className="text-[15px] leading-snug font-medium text-white">
          {number && <span className="mr-2 font-normal text-muted-foreground tabular-nums">Figure {number}</span>}
          {title}
        </p>
        {caption && <p className="mt-1.5 max-w-[70ch] text-sm leading-relaxed text-muted-foreground">{caption}</p>}
      </figcaption>
      {children}
      {note && <div className="mt-4 text-[13px] leading-relaxed text-muted-foreground">{note}</div>}
    </figure>
  )
}

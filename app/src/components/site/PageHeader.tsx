import type { ReactNode } from "react"
import { ChevronLeftIcon } from "lucide-react"
import { longDate } from "@/lib/site-data"
import { cn } from "@/lib/utils"

type Props = {
  title: ReactNode
  /** One or two sentences in our own words. */
  lede?: ReactNode
  /** ISO date from stats.asOf. Rendered as "Data as of December 2, 2026". Pass null while loading. */
  asOf?: string | null
  /** Replaces or extends the stamp line, for example "Essay published March 18, 2026". */
  stamp?: ReactNode
  /** Link back up one level, for detail pages: { label: "Firms", href: href.firms() }. */
  parent?: { label: string; href: string }
  /** A single action on the right (one per page), for example a download button. */
  action?: ReactNode
  className?: string
}

/** Top of every index page: optional link to the parent page, the h1, a short lede and a small "data as of" stamp. */
export function PageHeader({ title, lede, asOf, stamp, parent, action, className }: Props) {
  return (
    <div className={cn("pt-10 pb-8 sm:pt-16 sm:pb-12", className)} data-testid="page-header">
      {parent && (
        <a href={parent.href} className="press mb-5 inline-flex items-center gap-1 rounded-sm text-[13px] text-muted-foreground outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring" data-testid="page-parent">
          <ChevronLeftIcon className="size-3.5" />
          {parent.label}
        </a>
      )}
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        <div className="min-w-0">
          <h1 className="max-w-[20ch] text-[34px] leading-[1.04] font-medium tracking-[-0.035em] text-balance sm:text-[52px]" data-testid="page-title" style={{ viewTransitionName: "page-title" }}>
            {title}
          </h1>
          {lede && <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-pretty text-[#aab1bf] sm:mt-5 sm:text-[17px]">{lede}</p>}
          {(asOf || stamp) && (
            <p className="mt-4 text-[13px] text-muted-foreground tabular-nums" data-testid="page-stamp">
              {asOf && <>Data as of {longDate(asOf)}</>}
              {asOf && stamp && <span aria-hidden="true">{" · "}</span>}
              {stamp}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  )
}

import { useEffect, type ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
import { ConceptFooter } from "@/components/Brand"
import type { SectionId } from "@/components/site/PrimaryNav"
import { cn } from "@/lib/utils"

type Props = {
  /** Which of the seven sections this page belongs to. A firm page is "firms", a sector page is "index". */
  current: SectionId
  /** Browser tab title, without the site suffix. */
  title: string
  /** The matching page on ai-transformation.fyi, shown in the footer. Use SOURCE from lib/site-data. */
  source?: string
  /** "wide" (1240px) for tables and charts, "text" (760px) for long-form reading. */
  width?: "wide" | "text"
  children: ReactNode
}

/**
 * Frame for every index page: room for the shared header (SiteHeader, rendered by App) and the footer with the
 * concept disclaimer and a source link. `current` is kept for the page's data-section attribute.
 */
export function SiteShell({ current, title, source, width = "wide", children }: Props) {
  useEffect(() => {
    document.title = `${title} | Ciridae concept`
  }, [title])
  const frame = "mx-auto w-full max-w-[1240px] px-4 sm:px-8"
  return (
    <div className="flex min-h-svh flex-col" data-testid="site-shell" data-section={current}>
      <a href="#site-main" onClick={(e) => { e.preventDefault(); document.getElementById("site-main")?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:text-black">
        Skip to content
      </a>
      {/* The header itself is rendered once by App (SiteHeader) so it never remounts between pages. This keeps
          the 56px it occupies, so sticky offsets of top-14 on the pages stay right. */}
      <div aria-hidden="true" className="h-14 shrink-0" />
      <main id="site-main" tabIndex={-1} className={cn(frame, "flex-1 pb-20 outline-none sm:pb-28", width === "text" && "max-w-[760px]")}>
        {children}
      </main>
      <footer className="border-t border-[var(--hairline)]">
        <div className={cn(frame, "flex flex-col gap-3 py-8 sm:flex-row sm:items-start sm:justify-between sm:gap-10")}>
          <div className="max-w-[62ch] space-y-1.5">
            <ConceptFooter />
            <p className="text-xs leading-relaxed text-muted-foreground">Index scores are Ciridae's published opinions, not investment advice. Scores for public companies are our own AI estimates from 10-K filings.</p>
          </div>
          {source && (
            <a href={source} target="_blank" rel="noopener noreferrer" data-testid="site-source" className="inline-flex shrink-0 items-center gap-1 rounded-sm text-xs text-muted-foreground underline decoration-white/20 underline-offset-4 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring">
              This page on ai-transformation.fyi
              <ArrowUpRightIcon className="size-3" />
            </a>
          )}
        </div>
      </footer>
    </div>
  )
}

import type { ReactNode } from "react"
import { ArrowUpRightIcon } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  /** The matching page on ai-transformation.fyi. Use SOURCE from lib/site-data. */
  href: string
  /** Link text. Default "ai-transformation.fyi". */
  label?: string
  /** Our own sentence before the link. Default credits the scores to Ciridae. */
  children?: ReactNode
  className?: string
}

/**
 * Credit line under a table, chart or summary: says whose numbers these are and links to the original page.
 * Use it wherever we summarise instead of quoting Ciridae's text.
 */
export function SourceNote({ href, label = "ai-transformation.fyi", children, className }: Props) {
  return (
    <p className={cn("text-[13px] leading-relaxed text-muted-foreground", className)} data-testid="source-note">
      {children ?? "Scores and figures are Ciridae's, as published on"}{" "}
      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 rounded-sm text-[#c9cfda] underline decoration-white/25 underline-offset-4 outline-none hover:text-white hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
        {label}
        <ArrowUpRightIcon className="size-3.5" />
      </a>
    </p>
  )
}

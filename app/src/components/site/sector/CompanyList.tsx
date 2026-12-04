import { scoreText } from "@/components/site"
import { href } from "@/lib/route"
import type { SiteCompany } from "@/lib/site-data"

/** A short list of companies as links: name, lead firm and AI score. Used for a sector's highest and lowest scores. */
export function CompanyList({ title, companies, testId }: { title: string; companies: SiteCompany[] | null; testId: string }) {
  return (
    <div className="min-w-0">
      <h3 className="text-[15px] font-medium text-white">{title}</h3>
      <ol className="mt-3" data-testid={testId}>
        {companies
          ? companies.map((c) => (
              <li key={c.slug} className="border-b border-[var(--hairline)] last:border-b-0">
                <a href={href.company(c.slug)} data-company={c.slug} className="press -mx-2 flex items-baseline gap-3 rounded-md px-2 py-2.5 outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-white">{c.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">{c.firm.name}</span>
                  </span>
                  <span className="shrink-0 text-[15px] font-medium text-white tabular-nums">{scoreText(c.score)}</span>
                </a>
              </li>
            ))
          : Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="py-3.5" aria-hidden="true">
                <span className="block h-5 w-40 animate-pulse rounded bg-white/[0.06]" />
              </li>
            ))}
      </ol>
    </div>
  )
}

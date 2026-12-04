import { ArrowUpRightIcon } from "lucide-react"
import { BAR, LINK, Ledger, f1 } from "@/components/result/Parts"
import { Progress } from "@/components/ui/progress"
import { QUESTIONS } from "@/lib/assessment"
import { money } from "@/lib/estimator"
import { SECTION_LABEL, listNames, longDate, type PublicCompany, type SubCode } from "@/lib/public-data"

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

// The nine ratings with the sentence from the filing each one rests on.
export function Evidence({ company, method }: { company: PublicCompany; method: string }) {
  const groups = [
    { dim: "D" as const, label: "Durability", total: company.durability, about: "How well the position holds against AI" },
    { dim: "O" as const, label: "Opportunity", total: company.opportunity, about: "How much AI upside is still unrealized" },
  ]
  return (
    <div>
      {groups.map((g) => (
        <div key={g.dim} className="mt-12 first:mt-0">
          <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.14] pb-3">
            <h3 className="text-[19px] font-medium tracking-[-0.01em]">{g.label}</h3>
            <p className="text-sm text-muted-foreground">
              {g.about}. <span className="text-white tabular-nums">{f1(g.total)}</span> of 100
            </p>
          </div>
          <ul>
            {QUESTIONS.filter((q) => q.dim === g.dim).map((q) => {
              const e = company.subscores[q.code as SubCode]
              return (
                <li key={q.code} data-testid="evidence" data-code={q.code} className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-5 border-b border-white/[0.08] py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                  <div>
                    {/* fixed-width number column and a one-line title keep the bar on the same line in all nine rows */}
                    <div className="flex items-baseline justify-between gap-4">
                      <h4 className="truncate font-sans text-[15px] font-medium text-white">{q.topic}</h4>
                      <p className="w-[64px] shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                        <span className="text-[22px] leading-none font-medium text-white" data-testid="evidence-score">
                          {e.score}
                        </span>{" "}
                        of 10
                      </p>
                    </div>
                    <Progress value={e.score * 10} aria-label={`${q.topic}: ${e.score} of 10`} className={`mt-3 ${BAR} [&_[data-slot=progress-indicator]]:bg-white/80`} />
                    <p className="mt-4 text-sm leading-relaxed text-[#b4bbc8]" data-testid="evidence-rationale">
                      {e.rationale}
                    </p>
                  </div>
                  <figure className="relative max-w-[58ch] pl-7 md:pl-8">
                    <span aria-hidden="true" className="absolute top-[-0.12em] left-0 font-heading text-[40px] leading-none text-brand select-none">
                      “
                    </span>
                    <blockquote className="text-[17px] leading-[1.6] text-[#eef1f6] [overflow-wrap:anywhere] [text-wrap:pretty]">
                      <span data-testid="evidence-quote">{e.quote}</span>
                      <span aria-hidden="true">”</span>
                    </blockquote>
                    <figcaption className="mt-3 text-[13px] text-muted-foreground">
                      {company.filing.form}, {SECTION_LABEL[e.section] ?? e.section}
                    </figcaption>
                  </figure>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      <p className="mt-8 max-w-[72ch] text-[13px] leading-relaxed text-muted-foreground">
        <span data-testid="method-note">{method}</span> Every quote is verbatim from the filing and was checked by exact match.{" "}
        {company.calibrated_against && company.calibrated_against.length > 0 && <span data-testid="calibrated-against">Calibrated against Ciridae's ratings for {listNames(company.calibrated_against)}. </span>}
        <a href={company.filing.url} target="_blank" rel="noopener noreferrer" data-testid="filing-link" className={`${LINK} inline-flex items-center gap-1`}>
          Read the {company.filing.form} on sec.gov
          <ArrowUpRightIcon className="size-3.5" />
        </a>
      </p>
    </div>
  )
}

export function Reported({ company }: { company: PublicCompany }) {
  const f = company.financials
  const stats = [
    f.revenue !== null && { label: "Revenue", value: money(f.revenue), id: "rep-revenue" },
    f.operating_margin !== null && { label: "Operating margin", value: pct(f.operating_margin), id: "rep-opm" },
    f.employees !== null && { label: "Employees", value: f.employees.toLocaleString("en-US"), id: "rep-employees" },
    f.revenue_per_employee !== null && { label: "Revenue per employee", value: money(f.revenue_per_employee), id: "rep-rpe" },
    f.receivable_days !== null && { label: "Receivable days", value: f.receivable_days.toFixed(0), id: "rep-dso" },
  ].filter((s): s is { label: string; value: string; id: string } => !!s)
  const rows = stats.map((s) => ({ label: s.label, value: s.value, testId: s.id }))
  const half = Math.ceil(rows.length / 2)
  return (
    <div data-testid="reported" className="mb-10 rounded-2xl border border-white/[0.09] bg-card p-5 sm:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-[15px] font-medium">As reported</p>
        <p className="text-[13px] text-muted-foreground">
          {company.filing.form} for the fiscal year ended {longDate(f.fiscal_year_end)}, as filed with the SEC
        </p>
      </div>
      <div className="mt-4 grid gap-x-12 sm:grid-cols-2">
        <Ledger rows={rows.slice(0, half)} />
        <Ledger rows={rows.slice(half)} />
      </div>
    </div>
  )
}

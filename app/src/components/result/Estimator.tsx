import { type ReactNode } from "react"
import { Money, Num } from "@/components/Num"
import { NumberField } from "@/components/result/NumberField"
import { Ledger } from "@/components/result/Parts"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Card, CardContent } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ASSUMPTION_KEYS, BUSINESS_KEYS, DIGITS, LIMITS, estimate, money, type EstimatorInputs, type EstimatorKey } from "@/lib/estimator"

const BUSINESS_FIELDS: Record<string, { label: string; prefix?: string; suffix?: string; placeholder?: string }> = {
  rev: { label: "Annual revenue", prefix: "$", suffix: "M", placeholder: "0" },
  margin: { label: "EBITDA margin", suffix: "%" },
  head: { label: "Headcount", suffix: "people", placeholder: "0" },
  cost: { label: "Loaded cost per employee", prefix: "$", suffix: "K" },
}
// hints stay under 28 characters so every row is two lines tall, at any width
const ASSUMPTION_FIELDS: Record<string, { label: string; hint: string; suffix: string; sliderMax: number }> = {
  app: { label: "Share of work AI can touch", hint: "Information work in the day", suffix: "%", sliderMax: 100 },
  imp: { label: "Improvement on that work", hint: "Time saved where AI helps", suffix: "%", sliderMax: 100 },
  cm: { label: "Margin on added revenue", hint: "Contribution margin", suffix: "%", sliderMax: 100 },
  dso: { label: "Receivable days removed", hint: "From faster invoicing", suffix: "days", sliderMax: 60 },
  mult: { label: "Valuation multiple", hint: "Enterprise value to EBITDA", suffix: "x", sliderMax: 25 },
}
// one decimal at most, and none when it is a whole number: 2, 2.3
const short = (x: number) => String(Math.round(x * 10) / 10)

const FORMULAS: [string, string][] = [
  ["Time freed", "share of work AI can touch × improvement on that work × one half, since half of the gain is counted in year one"],
  ["Revenue per employee", "(revenue / headcount) / (1 - time freed): the same person carries more once that time is back"],
  ["Added revenue", "the rise in revenue per employee × headcount, which is revenue × time freed / (1 - time freed), held at 10% of revenue in year one"],
  ["EBITDA uplift", "added revenue × margin on added revenue"],
  ["EBITDA margin", "(current EBITDA + uplift) / (revenue + added revenue)"],
  ["Cash released", "revenue / 365 × receivable days removed"],
  ["Enterprise value added", "EBITDA uplift × valuation multiple"],
  ["Freed time at loaded cost", "headcount × loaded cost × time freed, with labor cost held at or below revenue minus EBITDA"],
]

// The one disclosure pattern for both cards: a title line with the chevron on it, one muted line under it,
// a hairline above, and the stock accordion height animation.
function Fold({ value, title, sub, testId, children }: { value: string; title: string; sub: string; testId: string; children: ReactNode }) {
  return (
    <Accordion>
      <AccordionItem value={value} className="border-t border-white/[0.08]">
        <AccordionTrigger data-testid={testId} className="gap-4 rounded-md border-0 py-4 hover:no-underline **:data-[slot=accordion-trigger-icon]:mt-[3px] hover:**:data-[slot=accordion-trigger-icon]:text-white">
          <span className="min-w-0">
            <span className="block text-[15px] leading-[22px] font-medium text-white">{title}</span>
            <span className="mt-0.5 block text-[13px] leading-5 font-normal text-muted-foreground">{sub}</span>
          </span>
        </AccordionTrigger>
        <AccordionContent className="pt-2 pb-4">{children}</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

type Props = {
  inputs: EstimatorInputs
  overrides: Partial<EstimatorInputs>
  setInput: (key: EstimatorKey, v: number) => void
  title: string
  lead: string
  notes?: Partial<Record<EstimatorKey, ReactNode>> // where a starting value came from
  fromAnswers: boolean
  prefillHint?: string // set when the first two assumptions start from ratings, not from the visitor's answers
}

export function Estimator({ inputs, overrides, setInput, title, lead, notes = {}, fromAnswers, prefillHint }: Props) {
  const out = estimate(inputs)
  const ready = inputs.rev > 0 // no revenue, no figure: nothing is assumed about the size of the business
  const sized = inputs.head > 0
  const needsHead = <span className="text-sm font-normal text-muted-foreground">Add headcount</span>
  const fieldNotes: Partial<Record<EstimatorKey, ReactNode>> = {
    ...notes,
    ...(out.laborCapped
      ? {
          cost: (
            <span data-testid="labor-capped">
              <span className="text-white">Too high for this revenue.</span> {inputs.head.toLocaleString("en-US")} people at this cost is {money(out.payroll)}, more than revenue minus EBITDA ({money(out.costBase)}). Labor is held at that.
            </span>
          ),
        }
      : {}),
  }
  const TAB = "flex-none px-0 group-data-horizontal/tabs:after:bottom-[-1px]"
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Card className="rounded-2xl border-white/[0.09] bg-card py-0 ring-0">
        <CardContent className="p-5 pb-1 sm:p-7 sm:pb-3">
          <p className="text-[15px] leading-[22px] font-medium">{title}</p>
          <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">{lead}</p>
          <div className="mt-6 mb-6 grid grid-cols-1 gap-5 min-[420px]:grid-cols-2">
            {BUSINESS_KEYS.map((k) => (
              <NumberField
                key={k}
                testId={`in-${k}`}
                label={BUSINESS_FIELDS[k].label}
                prefix={BUSINESS_FIELDS[k].prefix}
                suffix={BUSINESS_FIELDS[k].suffix}
                placeholder={BUSINESS_FIELDS[k].placeholder}
                blankZero={k === "rev" || k === "head"}
                value={inputs[k]}
                step={LIMITS[k].step}
                max={LIMITS[k].max}
                digits={DIGITS[k]}
                onChange={(v) => setInput(k, v)}
                note={fieldNotes[k] && <span data-testid={`note-${k}`}>{fieldNotes[k]}</span>}
              />
            ))}
          </div>
          <Fold value="assumptions" testId="assumptions-trigger" title="Assumptions" sub={prefillHint ? "Two start from the ratings, three are placeholders. Open to edit." : "Five placeholders, not benchmarks. Open to edit."}>
            <ul className="space-y-6">
              {ASSUMPTION_KEYS.map((k) => {
                const f = ASSUMPTION_FIELDS[k]
                const prefilled = (fromAnswers || !!prefillHint) && (k === "app" || k === "imp") && overrides[k] === undefined
                const hint = prefilled ? (prefillHint ?? "From your assessment answer") : f.hint
                return (
                  <li key={k}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        {/* spans, not paragraphs: the accordion body gives paragraphs a bottom margin */}
                        <span className="block truncate text-sm leading-5 text-white">{f.label}</span>
                        <span className="block truncate text-[13px] leading-5 text-muted-foreground" data-testid={`hint-${k}`}>
                          {hint}
                        </span>
                      </div>
                      <NumberField compact testId={`in-${k}`} className="w-[112px] shrink-0" label={f.label} suffix={f.suffix} value={inputs[k]} step={LIMITS[k].step} max={LIMITS[k].max} digits={DIGITS[k]} onChange={(v) => setInput(k, v)} />
                    </div>
                    <Slider
                      aria-label={f.label}
                      className="mt-3"
                      min={0}
                      max={f.sliderMax}
                      step={LIMITS[k].step}
                      value={[Math.min(inputs[k], f.sliderMax)]}
                      onValueChange={(v) => setInput(k, Array.isArray(v) ? v[0] : v)}
                    />
                  </li>
                )
              })}
            </ul>
          </Fold>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-white/[0.09] bg-card py-0 ring-0 lg:sticky lg:top-20">
        <CardContent className="p-5 pb-1 sm:p-7 sm:pb-3">
          <p className="text-[15px] leading-[22px] font-medium">Year-one EBITDA uplift</p>
          {ready ? (
            <>
              <p className="mt-6 text-[56px] leading-none font-medium tracking-[-0.045em] sm:text-[76px]" aria-live="polite" aria-label={`Year-one EBITDA uplift ${money(out.uplift)}`}>
                <Money value={out.uplift} testId="out-uplift" />
              </p>
              <p className="mt-4 text-sm text-muted-foreground tabular-nums" data-testid="out-uplift-note">
                Illustrative estimate. {out.upliftPct === null ? "Enter a margin to compare it with current EBITDA." : `${out.upliftPct.toFixed(0)}% on current EBITDA of ${money(out.ebitda)}.`}
              </p>

              <Tabs defaultValue="pl" className="mt-8 gap-0">
                <TabsList variant="line" className="w-full justify-start gap-5 border-b border-white/[0.08] p-0">
                  <TabsTrigger value="pl" className={TAB}>P&amp;L</TabsTrigger>
                  <TabsTrigger value="cash" className={TAB} data-testid="tab-cash">Cash and value</TabsTrigger>
                  <TabsTrigger value="ops" className={TAB} data-testid="tab-ops">Operations</TabsTrigger>
                </TabsList>
                {/* three rows in every tab, so the card and the fold below never move when the tab changes */}
                <TabsContent value="pl">
                  <Ledger
                    flush
                    rows={[
                      { label: "Revenue per employee", value: sized ? <Money value={out.rpe} testId="out-rpe" /> : needsHead, note: sized ? `from ${money(out.rpeNow)} today, with ${out.freedPct.toFixed(1)}% of each person's time freed` : `${out.freedPct.toFixed(1)}% of each person's time freed` },
                      { label: "Added revenue", value: <Money value={out.addRev} testId="out-addrev" />, note: out.growthCapped ? `${short(out.growth)}% more, same headcount. Held at ${short(out.growth)}%: the freed time could carry ${short(out.growthCap)}%` : `${short(out.growth)}% more, same headcount` },
                      { label: "EBITDA margin", value: <Num value={out.newMargin} suffix="%" testId="out-margin" />, note: `from ${inputs.margin.toFixed(1)}% today, at ${short(inputs.cm)}% on the added revenue` },
                    ]}
                  />
                </TabsContent>
                <TabsContent value="cash">
                  <Ledger
                    flush
                    rows={[
                      { label: "Cash released from receivables", value: <Money value={out.cash} testId="out-cash" />, note: "One time, on current revenue" },
                      { label: "Enterprise value added", value: <Money value={out.ev} testId="out-ev" />, note: `Uplift at ${short(inputs.mult)}x EBITDA` },
                      { label: "Enterprise value today", value: <Money value={out.ebitda * inputs.mult} />, note: `Current EBITDA at ${short(inputs.mult)}x` },
                    ]}
                  />
                </TabsContent>
                <TabsContent value="ops">
                  <Ledger
                    flush
                    rows={[
                      { label: "Capacity freed", value: sized ? <Num value={out.fte} digits={out.fte >= 100 ? 0 : 1} suffix=" FTE" testId="out-fte" /> : needsHead, note: `${out.freedPct.toFixed(1)}% of working time, redeployed` },
                      { label: "Freed time at loaded cost", value: sized ? <Money value={out.capacity} testId="out-capacity" /> : needsHead, note: "Not counted as a saving" },
                      { label: "EBITDA after uplift", value: <Money value={out.ebitda + out.uplift} />, note: `from ${money(out.ebitda)} today` },
                    ]}
                  />
                </TabsContent>
              </Tabs>
            </>
          ) : (
            <div className="pt-6 pb-8" data-testid="estimator-empty">
              <p className="max-w-[20ch] font-heading text-[26px] leading-[1.15] font-medium tracking-[-0.025em] sm:text-[30px]">Enter your annual revenue to see the estimate.</p>
              <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">Nothing is assumed about the size of your business. Add headcount as well to see revenue per employee.</p>
            </div>
          )}

          <Fold value="how" testId="how-trigger" title="How this is calculated" sub="Every formula, and what is left out.">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-[13px] leading-5 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
              {FORMULAS.map(([term, formula]) => (
                <div key={term} className="contents">
                  <dt className="text-white max-sm:-mb-2.5">{term}</dt>
                  <dd className="text-muted-foreground">{formula}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 rounded-lg bg-white/[0.04] px-3.5 py-3 text-[13px] leading-5 text-muted-foreground" data-testid="how-note">
              <span className="text-white">This is the most the freed time can carry.</span> Half of the full gain is counted in year one, while the tools are rolled out. It assumes every freed hour is filled with paid work, with headcount held flat, so the time is not also counted as a cost saving. A business that cannot sell more gets less. Left out: the cost of building and running the systems, one-time change costs, pricing effects and taxes.
            </p>
          </Fold>
        </CardContent>
      </Card>
    </div>
  )
}

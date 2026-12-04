import { useState } from "react"
import { ArrowRightIcon } from "lucide-react"
import { ExitButton } from "@/components/FlowControls"
import { Brand } from "@/components/Brand"
import { NumberField } from "@/components/result/NumberField"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import { QUESTIONS } from "@/lib/assessment"
import { money, type EstimatorInputs } from "@/lib/estimator"
import type { Route } from "@/lib/route"
import { useIndex } from "@/lib/use-index"

type Props = {
  vertical?: string
  est: Partial<EstimatorInputs>
  navigate: (r: Route, opts?: { replace?: boolean }) => void
  back: (fallback: Route) => void
}

const OTHER = "other"

// Three inputs, then the public companies most like the visitor. No score is promised here.
export function Like({ vertical, est, navigate, back }: Props) {
  const ix = useIndex()
  const [pick, setPick] = useState(vertical ?? "")
  const [rev, setRev] = useState(est.rev ?? 0)
  const [head, setHead] = useState(est.head ?? 0)
  const other = pick === OTHER
  const ready = other || (pick !== "" && rev > 0 && head > 0)
  const options = [...(ix?.pub.verticals ?? []).map((v) => ({ key: v.key, label: v.label, note: `${v.count} public companies scored` })), { key: OTHER, label: "Something else", note: "No public comparables yet" }]

  const submit = () => {
    if (!ready) return
    if (other) navigate({ screen: "assess", q: 1, answers: QUESTIONS.map(() => null), est: {} })
    else {
      // leave what was typed in this entry of the history, so the browser's Back returns to a filled form
      navigate({ screen: "like", vertical: pick, est: { rev, head } }, { replace: true })
      navigate({ screen: "result", vertical: pick, est: { rev, head } })
    }
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[720px] flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between py-5">
        <Brand onClick={() => navigate({ screen: "home" })} />
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">About a minute</p>
          <ExitButton onExit={() => back({ screen: "home" })} />
        </div>
      </header>
      <main className="flex-1 py-8 sm:py-14">
        <h1 className="text-[30px] leading-[1.08] font-medium tracking-[-0.03em] text-balance sm:text-[44px]">Find companies like yours</h1>
        <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-muted-foreground">
          A private company often does the same kind of work as some public one. Tell us three things and we will show the public companies in your line of work, scored from their SEC filings.
        </p>

        <form
          className="mt-10"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <p id="like-vertical" className="text-sm text-white">
            What kind of business is it?
          </p>
          {!ix ? (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[66px] rounded-xl" />
              ))}
            </div>
          ) : (
            <RadioGroup value={pick} onValueChange={(v) => setPick(String(v))} aria-labelledby="like-vertical" className="mt-3 gap-2.5 sm:grid-cols-2">
              {options.map((o) => (
                <label
                  key={o.key}
                  data-testid={`like-v-${o.key}`}
                  className="press flex cursor-pointer items-center gap-4 rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 py-3 hover:border-white/25 hover:bg-white/[0.04] has-data-checked:border-brand has-data-checked:bg-brand-soft has-focus-visible:ring-2 has-focus-visible:ring-ring"
                >
                  <span className="flex-1">
                    <span className="block text-[15px] text-white">{o.label}</span>
                    <span className="block text-[13px] text-muted-foreground">{o.note}</span>
                  </span>
                  <RadioGroupItem value={o.key} className="data-checked:border-brand data-checked:bg-brand focus-visible:ring-0" />
                </label>
              ))}
            </RadioGroup>
          )}

          {other ? (
            <p className="mt-8 max-w-[56ch] text-sm leading-relaxed text-muted-foreground" data-testid="like-other-note">
              Public comparables only cover those verticals so far. Nine questions on the same framework will still give you a directional score.
            </p>
          ) : (
            <div className="mt-8 grid gap-5 min-[420px]:grid-cols-2">
              <NumberField testId="like-rev" label="Annual revenue" prefix="$" suffix="M" value={rev} max={100000} digits={1} onChange={setRev} blankZero />
              <NumberField testId="like-head" label="Headcount" suffix="people" value={head} max={1000000} onChange={setHead} blankZero />
            </div>
          )}
          {!other && rev > 0 && head > 0 && (
            <p className="mt-4 text-[13px] text-muted-foreground tabular-nums" data-testid="like-rpe">
              That is {money((rev * 1e6) / head)} of revenue per employee, which is what the match leans on most.
            </p>
          )}

          <Button type="submit" size="lg" disabled={!ready} data-testid="like-submit" className="mt-8 h-11 rounded-full px-5 text-[15px]">
            {other ? "Answer nine questions" : "Show companies like mine"}
            <ArrowRightIcon />
          </Button>
        </form>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-white/[0.08] py-4 text-xs text-muted-foreground">
        <span>Nothing you enter leaves this page.</span>
        <button type="button" data-testid="like-skip" onClick={() => navigate({ screen: "assess", q: 1, answers: QUESTIONS.map(() => null), est: {} })} className="rounded-sm text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
          Skip to the nine questions
        </button>
      </footer>
    </div>
  )
}

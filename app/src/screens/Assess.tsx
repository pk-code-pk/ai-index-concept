import { useCallback, useEffect, useRef } from "react"
import { ArrowRightIcon } from "lucide-react"
import { ExitButton, PrevButton } from "@/components/FlowControls"
import { Brand } from "@/components/Brand"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { TransitionPanel } from "@/components/ui/transition-panel"
import { D_COUNT, QUESTIONS, hasDurabilityOnly } from "@/lib/assessment"
import type { EstimatorInputs } from "@/lib/estimator"
import { comparables, readComparables } from "@/lib/public-data"
import type { Answers, Route } from "@/lib/route"
import { useIndex } from "@/lib/use-index"

type Props = {
  q: number // 1-based
  answers: Answers
  slug?: string
  companyName?: string
  vertical?: string // set on the "companies like yours" path: durability first, opportunity optional
  fork?: boolean // the choice between borrowing the comparables' opportunity and answering four more
  est?: Partial<EstimatorInputs>
  navigate: (r: Route, opts?: { replace?: boolean }) => void
  back: (fallback: Route) => void
}

const N = QUESTIONS.length

export function Assess({ q, answers, slug, vertical, fork = false, est = {}, navigate, back }: Props) {
  const index = q - 1
  const answered = answers.filter((a) => a !== null).length
  // on the comparables path the first five questions stand alone until the visitor opts into the rest
  const total = vertical && q <= D_COUNT && answers.slice(D_COUNT).every((a) => a === null) ? D_COUNT : N
  const ix = useIndex()
  const borrowed = vertical && ix ? readComparables(comparables(ix.pub, vertical, (est.rev ?? 0) * 1e6, est.head ?? 0)).opportunity : null
  const at = useCallback((to: number, a: Answers): Route => ({ screen: "assess", q: to, answers: a, slug, vertical, est }), [slug, vertical, est])
  const current = answers[index]
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastQ = useRef(q)
  const direction = q >= lastQ.current ? 1 : -1
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    lastQ.current = q
    if (timer.current) clearTimeout(timer.current)
    heading.current?.focus({ preventScroll: true })
    scrollTo({ top: 0 })
  }, [q])
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const advance = useCallback(
    (from: Answers) => {
      if (from[index] === null) return
      if (vertical && index === D_COUNT - 1 && hasDurabilityOnly(from)) navigate({ ...at(q, from), fork: true } as Route)
      else if (index < N - 1) navigate(at(q + 1, from))
      else if (from.every((a) => a !== null)) navigate({ screen: "result", slug, vertical, answers: from, est: vertical ? est : {} })
    },
    [index, q, slug, vertical, est, at, navigate],
  )

  const choose = useCallback(
    (i: number, thenAdvance: boolean) => {
      const next = answers.map((a, k) => (k === index ? i : a))
      navigate(at(q, next), { replace: true })
      if (timer.current) clearTimeout(timer.current)
      // a short beat so the choice is seen before the next question slides in
      if (thenAdvance) timer.current = setTimeout(() => advance(next), 260)
    },
    [answers, index, q, at, navigate, advance],
  )

  // Leaving the flow goes where the visitor came from: their result if they started from one, otherwise home.
  const exit = useCallback(() => {
    back(slug ? { screen: "result", slug, est: {} } : vertical ? { screen: "result", vertical, est } : { screen: "home" })
  }, [back, slug, vertical, est])

  const goBack = useCallback(() => {
    if (fork) return back(at(D_COUNT, answers))
    if (index > 0) back(at(q - 1, answers))
    else exit()
  }, [back, fork, index, q, answers, at, exit])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (fork) {
        if (e.key === "Backspace") {
          e.preventDefault()
          goBack()
        }
        return
      }
      if (e.key >= "1" && e.key <= "5") {
        e.preventDefault()
        choose(Number(e.key) - 1, true)
      } else if (e.key === "Enter" && current !== null) {
        e.preventDefault()
        advance(answers)
      } else if (e.key === "Backspace" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault()
        goBack()
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [choose, advance, goBack, current, answers, fork])

  const viaPointer = useRef(false)

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-[720px] flex-col px-4 sm:px-6">
      <header className="flex items-center justify-between py-5">
        <Brand onClick={() => navigate({ screen: "home" })} />
        <div className="flex items-center gap-3">
        <p className="text-sm text-muted-foreground tabular-nums" data-testid="assess-count" aria-live="polite">
          {fork ? "One choice left" : `Question ${q} of ${total}`}
        </p>
        <ExitButton onExit={exit} label={slug || vertical ? "Back to your result" : "Exit"} />
        </div>
      </header>
      {/* two segments, one per half of the framework: five durability questions, four on opportunity */}
      <div className="flex gap-1.5" data-testid="assess-progress">
        {(total === D_COUNT ? [[0, D_COUNT]] : [[0, D_COUNT], [D_COUNT, N]]).map(([from, to]) => {
          const done = answers.slice(from, to).filter((a) => a !== null).length
          return (
            <Progress
              key={from}
              value={(done / (to - from)) * 100}
              aria-label={`${from === 0 ? "Questions about how well your position holds" : "Questions about how much upside is left"}: ${done} of ${to - from} answered`}
              style={{ flexGrow: to - from, flexBasis: 0 }}
              className="[&_[data-slot=progress-indicator]]:bg-brand [&_[data-slot=progress-track]]:h-[3px] [&_[data-slot=progress-track]]:bg-white/10"
            />
          )
        })}
      </div>

      <main className="flex flex-1 flex-col py-8 sm:py-14">
        {fork ? (
          <section aria-labelledby="fork-title" data-testid="assess-fork">
            <h1 id="fork-title" className="text-[26px] leading-[1.15] font-medium tracking-[-0.025em] text-balance sm:text-[34px]">
              Where should the opportunity half come from?
            </h1>
            <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-muted-foreground">
              The public companies like yours do similar work, so their opportunity scores can stand in as a rough first guess. Your own answers describe your business, and take about two more minutes.
            </p>
            <div className="mt-8 grid gap-2.5">
              <button
                type="button"
                data-testid="fork-borrow"
                onClick={() => navigate({ screen: "result", vertical, answers, est })}
                className="press group flex items-center gap-4 rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 py-4 text-left outline-none hover:border-white/25 hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex-1">
                  <span className="block text-[15px] font-medium text-white">Use the comparables</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {borrowed ? `Their median opportunity is ${borrowed.median.toFixed(1)}, estimated from ${borrowed.n} 10-K filings.` : "The median opportunity of the public companies like yours."}
                  </span>
                </span>
                <ArrowRightIcon className="size-4 text-muted-foreground group-hover:text-white" />
              </button>
              <button
                type="button"
                data-testid="fork-own"
                onClick={() => navigate(at(D_COUNT + 1, answers))}
                className="press group flex items-center gap-4 rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 py-4 text-left outline-none hover:border-white/25 hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex-1">
                  <span className="block text-[15px] font-medium text-white">Answer four more questions</span>
                  <span className="mt-1 block text-sm text-muted-foreground">Your own read of how much AI could change the work.</span>
                </span>
                <ArrowRightIcon className="size-4 text-muted-foreground group-hover:text-white" />
              </button>
            </div>
            <div className="mt-8">
              <PrevButton onPrev={goBack} />
            </div>
          </section>
        ) : (
          <>
          <TransitionPanel
            activeIndex={index}
            custom={direction}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            variants={{
              enter: (dir: number) => ({ opacity: 0, x: 28 * dir, filter: "blur(4px)" }),
              center: { opacity: 1, x: 0, filter: "blur(0px)" },
              exit: (dir: number) => ({ opacity: 0, x: -28 * dir, filter: "blur(4px)" }),
            }}
          >
            {QUESTIONS.map((question, qi) => (
              <section key={question.code} aria-labelledby={`q-${question.code}`}>
                <h1
                  id={`q-${question.code}`}
                  ref={qi === index ? heading : undefined}
                  tabIndex={-1}
                  data-testid="assess-question"
                  className="text-[26px] leading-[1.15] font-medium tracking-[-0.025em] text-balance outline-none sm:text-[34px]"
                >
                  {question.q}
                </h1>
                <RadioGroup
                  value={answers[qi] === null ? "" : String(answers[qi])}
                  onValueChange={(v) => {
                    if (qi !== index) return
                    choose(Number(v), viaPointer.current)
                    viaPointer.current = false
                  }}
                  aria-labelledby={`q-${question.code}`}
                  className="mt-8 gap-2.5"
                >
                  {question.a.map((text, i) => (
                    <label
                      key={i}
                      data-testid="assess-option"
                      onPointerDown={() => (viaPointer.current = true)}
                      onKeyDown={() => (viaPointer.current = false)}
                      onClick={() => {
                        // clicking the answer that is already selected still moves on
                        if (qi === index && answers[qi] === i && viaPointer.current) {
                          viaPointer.current = false
                          advance(answers)
                        }
                      }}
                      className="press group/option flex cursor-pointer items-center gap-4 rounded-xl border border-white/[0.09] bg-white/[0.02] px-4 py-3.5 hover:border-white/25 hover:bg-white/[0.04] has-data-checked:border-brand has-data-checked:bg-brand-soft has-focus-visible:ring-2 has-focus-visible:ring-ring"
                    >
                      <span className="hidden size-6 shrink-0 place-items-center rounded-md border border-white/15 text-xs text-muted-foreground group-has-data-checked/option:border-brand group-has-data-checked/option:text-white sm:grid" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="flex-1 text-[15px] leading-snug text-white">{text}</span>
                      <RadioGroupItem value={String(i)} className="data-checked:border-brand data-checked:bg-brand focus-visible:ring-0" />
                    </label>
                  ))}
                </RadioGroup>
              </section>
            ))}
          </TransitionPanel>

          <div className="mt-8 flex items-center gap-2.5">
            <PrevButton onPrev={goBack} disabled={index === 0} />
            <Button size="lg" disabled={current === null} onClick={() => advance(answers)} data-testid="assess-next" className="h-11 rounded-full px-5 text-[15px]">
              {index === N - 1 ? "See my score" : "Continue"}
              <ArrowRightIcon />
            </Button>
          </div>
          </>
        )}
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-white/[0.08] py-4 text-xs text-muted-foreground">
        <span>Nothing you enter leaves this page.</span>
        <span className="hidden sm:inline">{fork ? "Backspace goes back" : "Keys 1 to 5 answer, Enter continues, Backspace goes back"}</span>
      </footer>
    </div>
  )
}

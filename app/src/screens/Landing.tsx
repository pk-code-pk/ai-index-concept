import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react"
import { AnimatePresence, motion } from "motion/react"
import { SearchIcon } from "lucide-react"
import LightPillar from "@/components/LightPillar"
import { ConceptFooter } from "@/components/Brand"
import LANDING from "@/data/landing.json"
import { loadIndex } from "@/lib/index-data"
import { hasNavigated } from "@/lib/route"

// three.js only serves the logo, so it loads after the hero text and search are up. The stage box is
// square in CSS and the canvas sits absolutely inside it, so nothing shifts when it arrives.
const ChromeLogo = lazy(() => import("@/components/hero/ChromeLogo").then((m) => ({ default: m.ChromeLogo })))

const warm = () => void loadIndex()

const d = (n: number) => ({ "--d": n }) as CSSProperties

export function Landing({ onSearch, onLike }: { onSearch: (initial?: string) => void; onLike: () => void }) {
  // count and placeholder names come from a tiny file built with the index (scripts/build-data.py),
  // so the landing page never pulls the full company table
  const count = LANDING.n
  const names = LANDING.names
  const [turn, setTurn] = useState(0)
  // reached from another page of the app, not a cold load: the opening pause is skipped (see index.css)
  const [returning] = useState(hasNavigated)

  // Search is the main action here, so fetch the company table once the page has settled and the browser is
  // idle: it never competes with first paint, and it is ready before most visitors start typing.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1))
    const t = window.setTimeout(() => idle(warm), 2500)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (names.length === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => setTurn((t) => t + 1), 2600)
    return () => clearInterval(id)
  }, [names.length])
  const placeholder = names.length ? names[turn % names.length] : "Your company name"

  return (
    <div className="relative" data-arrive={returning ? "nav" : undefined}>
      <main className="hero">
        <div className="hero-fx" aria-hidden="true">
          <LightPillar topColor="#2f6bff" bottomColor="#bfdbfe" intensity={0.72} pillarWidth={3} pillarRotation={20} interactive={false} clickPulse={false} />
        </div>

        <section className="hero-left">
          {/* shares its transition name with every index page's title, so the headline travels into it */}
          <h1 className="reveal" style={{ ...d(1), viewTransitionName: "page-title" }}>
            Find your AI
            <br />
            transformation
            <br />
            score.
          </h1>
          <p className="reveal mt-6 max-w-[400px] text-base leading-relaxed text-[#aab1bf] [text-shadow:0_0_14px_rgba(0,0,0,0.75)]" style={d(2)}>
            Ciridae scores {count ? count.toLocaleString("en-US") : "thousands of"} investor-backed companies on how well they hold up against AI and how much upside they have left. Yours may already be one of them.
          </p>
          <div className="reveal mt-8 max-w-[480px]" style={d(3)}>
            <button
              type="button"
              onClick={() => onSearch()}
              // warm the lookup on intent, before the click lands
              onPointerEnter={warm}
              onPointerDown={warm}
              onFocus={warm}
              data-testid="hero-search"
              aria-label="See your AI transformation score: search your company"
              className="press group relative flex h-16 w-full items-center gap-3 rounded-full border border-white/15 bg-black/55 pr-2 pl-6 text-left backdrop-blur-md outline-none hover:border-white/30 hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <SearchIcon className="size-[18px] shrink-0 text-[#aab1bf]" />
              <span className="relative h-6 min-w-0 flex-1 overflow-hidden text-base text-[#aab1bf]" data-testid="hero-placeholder">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span key={placeholder} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0 truncate">
                    {placeholder}
                  </motion.span>
                </AnimatePresence>
              </span>
              <kbd className="hidden h-6 min-w-6 shrink-0 place-items-center rounded-md border border-white/20 px-1.5 font-sans text-xs text-[#aab1bf] min-[901px]:grid" aria-hidden="true">
                /
              </kbd>
              <span className="shrink-0 rounded-full bg-white px-5 py-3 text-[15px] font-medium text-black transition-transform duration-150 group-hover:-translate-y-px">See your score</span>
            </button>
          </div>
          <p className="reveal mt-5 text-sm text-muted-foreground [text-shadow:0_0_14px_rgba(0,0,0,0.75)]" style={d(4)}>
            Not listed?{" "}
            <button type="button" onClick={onLike} data-testid="hero-like" className="press rounded-sm text-white underline decoration-white/30 underline-offset-4 outline-none hover:decoration-white focus-visible:ring-2 focus-visible:ring-ring">
              Find companies like yours
            </button>
          </p>
        </section>

        {/* the logo's box is shared with the header mark on every other page, so a route change flies it to the corner and back */}
        <section className="hero-stage">
          <div className="hero-logo-box" style={{ viewTransitionName: "brand-mark" }}>
            <Suspense fallback={null}>
              <ChromeLogo className="hero-three" />
            </Suspense>
          </div>
        </section>

        <section className="hero-right" aria-hidden="true" />

        <ConceptFooter className="reveal relative z-[2] col-span-full mt-10 self-end pb-6 min-[901px]:absolute min-[901px]:bottom-0 min-[901px]:left-0 min-[901px]:mt-0" />
      </main>
    </div>
  )
}

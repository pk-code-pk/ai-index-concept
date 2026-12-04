import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { motion } from "motion/react"
import { toast } from "sonner"
import { CompanySearch } from "@/components/CompanySearch"
import { SiteNavProvider } from "@/components/site/context"
import type { SectionId } from "@/components/site/PrimaryNav"
import { SiteHeader, useNavVariant } from "@/components/site/SiteHeader"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { QUESTIONS } from "@/lib/assessment"
import type { Company } from "@/lib/index-data"
import type { PublicCompany } from "@/lib/public-data"
import { isSiteRoute, useRoute, type Answers, type Route } from "@/lib/route"
import { useIndex } from "@/lib/use-index"
import { Assess } from "@/screens/Assess"
import { Landing } from "@/screens/Landing"
import { Like } from "@/screens/Like"
import { preloadSiteScreens, SITE_SCREENS } from "@/screens/site"

const loadResult = () => import("@/screens/Result")
const Result = lazy(loadResult)
// what a page needs before it can paint, so a view transition never captures an empty screen
const prepare = (next: Route) => (isSiteRoute(next) ? SITE_SCREENS[next.screen]() : next.screen === "result" ? loadResult() : undefined)
// Resolves once the screen that was just committed has rendered something. A lazy page shows its empty
// fallback for a tick even when its code is already loaded, and a transition must not capture that. 300ms at most.
const settle = () =>
  new Promise<void>((done) => {
    const el = document.querySelector<HTMLElement>('[data-testid="screen"]')
    const there = () => !!el && Array.from(el.children).some((c) => (c as HTMLElement).style.display !== "none")
    if (!el || there()) return done()
    const finish = () => {
      mo.disconnect()
      clearTimeout(t)
      done()
    }
    const mo = new MutationObserver(() => there() && finish())
    const t = setTimeout(finish, 300)
    mo.observe(el, { childList: true, attributes: true, attributeFilter: ["style"], subtree: true })
  })
// Browsers with view transitions cross-fade route changes themselves (see index.css); the rest get a plain fade.
const VIEW_TRANSITIONS = typeof document !== "undefined" && "startViewTransition" in document
const SECTION_OF: Partial<Record<Route["screen"], SectionId>> = { index: "index", sector: "index", companies: "companies", firms: "firms", firm: "firms", chart: "chart", "public-comps": "public-comps", methodology: "methodology", essay: "essay" }
// the index site: one chunk per page, none of it in the landing bundle
const IndexHub = lazy(SITE_SCREENS.index)
const Companies = lazy(SITE_SCREENS.companies)
const Firms = lazy(SITE_SCREENS.firms)
const FirmDetail = lazy(SITE_SCREENS.firm)
const SectorDetail = lazy(SITE_SCREENS.sector)
const Chart = lazy(SITE_SCREENS.chart)
const PublicComps = lazy(SITE_SCREENS["public-comps"])
const Methodology = lazy(SITE_SCREENS.methodology)
const Essay = lazy(SITE_SCREENS.essay)
const blank = (): Answers => QUESTIONS.map(() => null)

export default function App() {
  const { route, navigate, back } = useRoute({ prepare, settle })
  const navVariant = useNavVariant()
  const site = isSiteRoute(route)
  // the landing page and the index site need nothing from the lookup index; the guided screens use it for titles and names
  const ix = useIndex(route.screen !== "home" && !site)
  const [search, setSearch] = useState<{ open: boolean; initial: string }>({ open: false, initial: "" })
  const openSearch = useCallback((initial = "") => setSearch({ open: true, initial }), [])
  const siteNav = useMemo(() => ({ navigate, openSearch }), [navigate, openSearch])

  // once a visitor is on the index site, fetch the other pages' code while the browser is idle
  useEffect(() => {
    if (!site) return
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1))
    const t = window.setTimeout(() => idle(preloadSiteScreens), 600)
    return () => clearTimeout(t)
  }, [site])

  // Answers given in this visit. If browser Back lands on an earlier question, later answers are
  // filled back in instead of being lost.
  const memory = useRef<Answers>(blank())
  useEffect(() => {
    // Leaving the questions (to a result, home, anywhere) clears the memory, so a fresh start never inherits
    // old answers. Going Back from a result still restores them, because the question URL carries its answers.
    if (route.screen !== "assess") memory.current = blank()
    if (route.screen !== "assess" || route.fork) return
    const merged = route.answers.map((a, i) => a ?? memory.current[i])
    memory.current = merged
    if (merged.some((a, i) => a !== route.answers[i])) navigate({ ...route, answers: merged }, { replace: true })
  }, [route, navigate])

  const startAssessment = useCallback(
    (slug?: string) => {
      memory.current = blank()
      setSearch((s) => ({ ...s, open: false }))
      navigate({ screen: "assess", q: 1, answers: blank(), slug, est: {} })
    },
    [navigate],
  )

  const pick = useCallback(
    (company: Company) => {
      setSearch((s) => ({ ...s, open: false }))
      if (company.score === null) {
        toast(`${company.name} is listed but not scored yet`, { description: "Nine questions will give you a directional score." })
        startAssessment(company.slug)
        return
      }
      navigate({ screen: "result", slug: company.slug, est: {} })
    },
    [navigate, startAssessment],
  )

  const pickPublic = useCallback(
    (company: PublicCompany) => {
      setSearch((s) => ({ ...s, open: false }))
      navigate({ screen: "result", ticker: company.ticker, est: {} })
    },
    [navigate],
  )
  const findLike = useCallback(() => {
    memory.current = blank()
    setSearch((s) => ({ ...s, open: false }))
    navigate({ screen: "like", est: {} })
  }, [navigate])

  // On the landing page any typing starts the lookup. "/" and Cmd or Ctrl K open it everywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        openSearch()
      } else if (e.metaKey || e.ctrlKey || e.altKey || search.open) {
        return
      } else if (e.key === "/" && route.screen !== "assess" && route.screen !== "like") {
        e.preventDefault()
        openSearch()
      } else if (route.screen === "home" && /^[a-z0-9]$/i.test(e.key)) {
        e.preventDefault()
        openSearch(e.key)
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [openSearch, route.screen, search.open])

  // page title per screen
  const pubName = route.screen === "result" && route.ticker ? ix?.pub.byTicker.get(route.ticker)?.display : undefined
  const coName = route.screen === "result" && route.slug ? ix?.bySlug.get(route.slug)?.name : undefined
  useEffect(() => {
    if (isSiteRoute(route)) return // SiteShell names its own page
    const part =
      route.screen === "home" ? "AI transformation score"
      : route.screen === "like" ? "Find companies like yours"
      : route.screen === "assess" ? (route.fork ? "One choice left" : `Question ${route.q}`)
      : route.vertical ? (route.answers ? "Your estimate" : "Companies like yours")
      : (pubName ?? coName ?? "Your score")
    document.title = `${part} | Ciridae concept`
  }, [route, pubName, coName])

  return (
    <TooltipProvider delay={150}>
     <SiteNavProvider value={siteNav}>
      {/* a short cross-fade between screens: the new screen is interactive at once, nothing waits on an exit.
          The index pages share one key, so moving between them swaps the content without fading the header. */}
      {/* one header for the landing page and the index, mounted once so it never redraws between pages */}
      {(route.screen === "home" || site) && <SiteHeader variant={navVariant} current={SECTION_OF[route.screen]} home={route.screen === "home"} onHome={() => navigate({ screen: "home" })} onSearch={() => openSearch()} onIntent={preloadSiteScreens} />}
      <motion.div key={site ? "site" : route.screen} data-testid="screen" data-screen={route.screen} initial={VIEW_TRANSITIONS ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.24, ease: "easeOut" }}>
        {route.screen === "home" && <Landing onSearch={openSearch} onLike={findLike} />}
        {route.screen === "like" && <Like key={`${route.vertical ?? ""}|${route.est.rev ?? ""}|${route.est.head ?? ""}`} vertical={route.vertical} est={route.est} navigate={navigate} back={back} />}
        {route.screen === "assess" && (
          <Assess q={route.q} answers={route.answers} slug={route.slug} companyName={route.slug ? ix?.bySlug.get(route.slug)?.name : undefined} vertical={route.vertical} fork={route.fork} est={route.est} navigate={navigate} back={back} />
        )}
        {route.screen === "result" && (
          <Suspense fallback={null}>
            <Result key={`${route.slug ?? ""}|${route.ticker ?? ""}|${route.vertical ?? ""}|${route.answers?.join("") ?? ""}`} route={route} navigate={navigate} openSearch={openSearch} />
          </Suspense>
        )}
        {site && (
          <Suspense fallback={null}>
            {route.screen === "index" && <IndexHub route={route} />}
            {route.screen === "companies" && <Companies route={route} />}
            {route.screen === "firms" && <Firms route={route} />}
            {route.screen === "firm" && <FirmDetail key={route.slug} route={route} />}
            {route.screen === "sector" && <SectorDetail key={route.slug} route={route} />}
            {route.screen === "chart" && <Chart route={route} />}
            {route.screen === "public-comps" && <PublicComps route={route} />}
            {route.screen === "methodology" && <Methodology route={route} />}
            {route.screen === "essay" && <Essay route={route} />}
          </Suspense>
        )}
      </motion.div>
      <CompanySearch open={search.open} initialQuery={search.initial} onOpenChange={(open) => setSearch((s) => ({ ...s, open }))} onPick={pick} onPickPublic={pickPublic} onLike={findLike} onAssess={() => startAssessment()} />
      <Toaster theme="dark" position="bottom-center" offset={84} mobileOffset={84} toastOptions={{ classNames: { toast: "cn-toast rounded-xl! border-[var(--line)]! bg-[#0e0f12]! text-white! shadow-[0_16px_48px_rgba(0,0,0,0.6)]! font-sans", description: "text-muted-foreground!" } }} />
     </SiteNavProvider>
    </TooltipProvider>
  )
}

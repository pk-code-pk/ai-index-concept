import { useCallback, useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { D_COUNT, QUESTIONS, hasAll, hasDurabilityOnly } from "@/lib/assessment"
import { ASSUMPTION_KEYS, BUSINESS_KEYS, clampInput, type EstimatorInputs, type EstimatorKey } from "@/lib/estimator"

// All state lives in the URL hash, so refresh, Back, Forward and a pasted link all restore it.
//   #/                                landing
//   #/assess?q=3&a=420000000          assessment, question 3, answers so far (1 to 5, 0 = unanswered)
//   #/result?c=planet-dds&...         Ciridae's published score for an index company
//   #/result?p=ROL&...                a public company, estimated from its 10-K
//   #/result?a=423513344&...          self-assessed score (c may ride along to keep the company name)
//   #/like?v=field-services           "companies like yours" entry
//   #/result?v=field-services&rev=40&head=220          the comparables for a private company
//   #/result?v=...&rev=..&head=..&a=423510000           plus five durability answers (or all nine)
//   #/assess?v=...&rev=..&head=..&q=fork                the choice between own and borrowed opportunity
// The index site (see SITE_PLAN.md). Page state such as filters, sort and page rides in the query:
//   #/index?s=sectors                 hub, with its sub-section and filters
//   #/companies?q=dental&firm=eqt&vertical=healthcare&industry=...&sort=-score&page=2
//   #/firms    #/firms/eqt            firm table, one firm
//   #/sectors/healthcare              one vertical
//   #/chart    #/public-comps    #/methodology    #/on-transformation
// A company's own page stays #/result?c={slug}.
export type Answers = (number | null)[]
type Est = Partial<EstimatorInputs>
/** Sanitized query of a site page: only the keys that page allows, no empty values, values at most 80 characters. */
export type Query = Readonly<Record<string, string>>
type FlatScreen = "index" | "companies" | "firms" | "chart" | "public-comps" | "methodology" | "essay"
export type SiteRoute = { [S in FlatScreen]: { screen: S; query: Query } }[FlatScreen] | { screen: "firm"; slug: string; query: Query } | { screen: "sector"; slug: string; query: Query }
export type SiteScreen = SiteRoute["screen"]
export type Route =
  | { screen: "home" }
  | { screen: "like"; vertical?: string; est: Est }
  | { screen: "assess"; q: number; fork?: boolean; answers: Answers; slug?: string; vertical?: string; est: Est }
  | { screen: "result"; slug?: string; ticker?: string; vertical?: string; answers?: Answers; est: Est }
  | SiteRoute
/** The route of one screen, for page props: RouteOf<"companies">. */
export type RouteOf<S extends Route["screen"]> = Extract<Route, { screen: S }>

// The query keys each site page keeps, in the order they are written. Anything else in a pasted link is dropped.
//   q free text, sort "key" or "-key" for descending, page 2 and up (1 is the default and never written),
//   quad star | fortress | hail-mary | cooked, s a sub-section or chapter id, the rest are slugs or names.
export const SITE_KEYS: Record<SiteScreen, readonly string[]> = {
  index: ["s", "metric", "view", "sector", "q", "firm", "vertical", "industry", "quad", "sort", "page"],
  companies: ["q", "firm", "vertical", "industry", "quad", "sort", "page"],
  firms: ["q", "sort", "page"],
  firm: ["q", "vertical", "quad", "sort", "page"],
  sector: ["view", "q", "firm", "industry", "quad", "sort", "page"],
  chart: ["color", "firm", "vertical", "industry", "quad", "c"],
  "public-comps": ["q", "vertical", "industry", "sort"],
  methodology: ["s"],
  essay: ["s"],
}
const SITE_PATHS: Record<FlatScreen, string> = {
  index: "/index",
  companies: "/companies",
  firms: "/firms",
  chart: "/chart",
  "public-comps": "/public-comps",
  methodology: "/methodology",
  essay: "/on-transformation",
}
const QUADS = ["star", "fortress", "hail-mary", "cooked"]

const cleanValue = (key: string, raw: string): string | undefined => {
  const v = raw.trim().slice(0, 80).trim()
  if (!v) return undefined
  if (key === "page") return /^[1-9]\d{0,3}$/.test(v) && Number(v) >= 2 ? String(Number(v)) : undefined
  if (key === "sort") return /^-?[a-z][a-z0-9]{0,15}$/i.test(v) ? v : undefined
  if (key === "quad") return QUADS.includes(v) ? v : undefined
  return v
}

/** Keeps the allowed keys of a page, cleaned and in canonical order. Use it for anything headed into a site route. */
export function cleanQuery(screen: SiteScreen, input: Record<string, string | number | null | undefined> | URLSearchParams): Query {
  const out: Record<string, string> = {}
  for (const key of SITE_KEYS[screen]) {
    const raw = input instanceof URLSearchParams ? input.get(key) : input[key]
    const v = raw === null || raw === undefined ? undefined : cleanValue(key, String(raw))
    if (v !== undefined) out[key] = v
  }
  return out
}

const pathSlug = (raw: string | undefined): string | undefined => {
  if (!raw) return undefined
  try {
    const s = decodeURIComponent(raw).trim().toLowerCase()
    return s && s.length <= 120 && !/[\s/?#]/.test(s) ? s : undefined
  } catch {
    return undefined
  }
}

function parseSite(path: string, p: URLSearchParams): SiteRoute | null {
  const [, head, tail, extra] = path.split("/")
  if (extra !== undefined && extra !== "") return null
  if (head === "firms" || head === "sectors") {
    const slug = pathSlug(tail)
    if (slug) return head === "firms" ? { screen: "firm", slug, query: cleanQuery("firm", p) } : { screen: "sector", slug, query: cleanQuery("sector", p) }
    if (tail) return null
    // "#/sectors" has no page of its own: sectors are a section of the hub
    return head === "firms" ? { screen: "firms", query: cleanQuery("firms", p) } : { screen: "index", query: cleanQuery("index", { s: "sectors" }) }
  }
  if (tail) return null
  for (const screen of Object.keys(SITE_PATHS) as FlatScreen[]) {
    if (SITE_PATHS[screen] === `/${head}`) return { screen, query: cleanQuery(screen, p) } as SiteRoute
  }
  return null
}

export const isSiteRoute = (r: Route): r is SiteRoute => "query" in r

const N = QUESTIONS.length
const EST_KEYS: EstimatorKey[] = [...BUSINESS_KEYS, ...ASSUMPTION_KEYS]

export const encodeAnswers = (a: Answers) => a.map((v) => (v === null ? 0 : v + 1)).join("")
const decodeAnswers = (s: string | null): Answers =>
  Array.from({ length: N }, (_, i) => {
    const v = Number(s?.[i])
    return v >= 1 && v <= 5 ? v - 1 : null
  })

export function parseRoute(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#/, "").split("?")
  const p = new URLSearchParams(query)
  const site = parseSite(path.replace(/\/+$/, ""), p)
  if (site) return site
  const slug = p.get("c") || undefined
  const ticker = p.get("p")?.toUpperCase() || undefined
  const vertical = p.get("v") || undefined
  const answers = decodeAnswers(p.get("a"))
  const est: Est = {}
  for (const k of EST_KEYS) {
    const raw = p.get(k)
    if (raw !== null && raw !== "" && Number.isFinite(Number(raw))) est[k] = clampInput(k, Number(raw))
  }
  const sized = (est.rev ?? 0) > 0 && (est.head ?? 0) > 0
  if (path === "/like") return { screen: "like", vertical, est }
  if (path === "/assess") {
    if (vertical && !sized) return { screen: "like", vertical, est }
    const firstOpen = answers.findIndex((v) => v === null)
    const reachable = firstOpen === -1 ? N : firstOpen + 1
    if (vertical && p.get("q") === "fork" && hasDurabilityOnly(answers)) return { screen: "assess", q: D_COUNT, fork: true, answers, vertical, est }
    const q = Math.min(Math.max(Number(p.get("q")) || 1, 1), reachable)
    return { screen: "assess", q, answers, slug, vertical, est }
  }
  if (path === "/result") {
    const usable = hasAll(answers) || (vertical && hasDurabilityOnly(answers)) ? answers : undefined
    if (ticker) return { screen: "result", ticker, est }
    if (vertical) return sized ? { screen: "result", vertical, answers: usable, est } : { screen: "like", vertical, est }
    if (slug || (usable && hasAll(usable))) return { screen: "result", slug, answers: usable, est }
  }
  return { screen: "home" }
}

export function routeToHash(r: Route): string {
  if (r.screen === "home") return "#/"
  if (isSiteRoute(r)) {
    const path = r.screen === "firm" ? `/firms/${encodeURIComponent(r.slug)}` : r.screen === "sector" ? `/sectors/${encodeURIComponent(r.slug)}` : SITE_PATHS[r.screen]
    const q = new URLSearchParams(cleanQuery(r.screen, r.query)).toString()
    return q ? `#${path}?${q}` : `#${path}`
  }
  const p = new URLSearchParams()
  const putEst = (est: Est) => {
    for (const k of EST_KEYS) if (est[k] !== undefined) p.set(k, String(est[k]))
  }
  if (r.screen === "like") {
    if (r.vertical) p.set("v", r.vertical)
    putEst(r.est)
    const q = p.toString()
    return q ? `#/like?${q}` : "#/like"
  }
  if (r.screen === "assess") {
    p.set("q", r.fork ? "fork" : String(r.q))
    if (r.answers.some((v) => v !== null)) p.set("a", encodeAnswers(r.answers))
    if (r.slug) p.set("c", r.slug)
    if (r.vertical) p.set("v", r.vertical)
    putEst(r.est)
    return `#/assess?${p}`
  }
  if (r.slug) p.set("c", r.slug)
  if (r.ticker) p.set("p", r.ticker)
  if (r.vertical) p.set("v", r.vertical)
  if (r.answers) p.set("a", encodeAnswers(r.answers))
  putEst(r.est)
  return `#/result?${p}`
}

export const absoluteUrl = (r: Route) => `${location.origin}${location.pathname}${location.search}${routeToHash(r)}`

/** Links for plain anchors: <a href={href.firm("eqt")}>. Plain links are first-class, see useRoute. */
export const href = {
  home: "#/",
  index: (query: Record<string, string | number | null | undefined> = {}) => routeToHash({ screen: "index", query: cleanQuery("index", query) }),
  companies: (query: Record<string, string | number | null | undefined> = {}) => routeToHash({ screen: "companies", query: cleanQuery("companies", query) }),
  company: (slug: string) => routeToHash({ screen: "result", slug, est: {} }),
  publicCompany: (ticker: string) => routeToHash({ screen: "result", ticker, est: {} }),
  firms: (query: Record<string, string | number | null | undefined> = {}) => routeToHash({ screen: "firms", query: cleanQuery("firms", query) }),
  firm: (slug: string) => routeToHash({ screen: "firm", slug, query: {} }),
  sector: (slug: string) => routeToHash({ screen: "sector", slug, query: {} }),
  chart: (query: Record<string, string | number | null | undefined> = {}) => routeToHash({ screen: "chart", query: cleanQuery("chart", query) }),
  publicComps: (query: Record<string, string | number | null | undefined> = {}) => routeToHash({ screen: "public-comps", query: cleanQuery("public-comps", query) }),
  methodology: (s?: string) => routeToHash({ screen: "methodology", query: cleanQuery("methodology", { s }) }),
  essay: (s?: string) => routeToHash({ screen: "essay", query: cleanQuery("essay", { s }) }),
} as const

export type NavigateOptions = { replace?: boolean; keepScroll?: boolean }

// Steps taken inside the app so far. Every history entry carries its count in history.state.i, so the in-app
// Back knows whether there is somewhere in the app to go back to.
let steps = 0

// Which page a route is. A view transition runs only when this changes, never for filter, sort or answer
// changes inside one page.
const pageKey = (r: Route) => {
  const x = r as { slug?: string; ticker?: string; vertical?: string }
  return `${r.screen}|${x.slug ?? ""}|${x.ticker ?? ""}|${r.screen === "result" ? (x.vertical ?? "") : ""}`
}
// True once the app has changed page at least once: the landing page uses it to tell a cold load from a return.
let moved = false
export const hasNavigated = () => moved
type TransitionDocument = Document & { startViewTransition?: (update: () => void | Promise<void>) => unknown }

// Where each history step was scrolled to when it was left. The app restores scroll itself: left to the
// browser, Back moves the outgoing page to the remembered place a moment before the new page replaces it.
const scrolls = new Map<number, number>()
// resolves once the page is tall enough to be scrolled to `y` (its rows may arrive a tick after the page), 300ms at most
const tallEnough = (y: number) =>
  new Promise<void>((done) => {
    const until = performance.now() + 300
    const check = () => (document.documentElement.scrollHeight >= y + innerHeight || performance.now() > until ? done() : void setTimeout(check, 16))
    check()
  })

// A title or logo that is scrolled out of sight must not take part in the shared-element move: it would fly
// in from beyond the top of the screen. Off screen it gives up its name, so its counterpart simply fades.
const SHARED = ["page-title", "brand-mark"]
const unshared = new Map<HTMLElement, string>()
const offscreenUnshared = () => {
  for (const el of document.querySelectorAll<HTMLElement>("[style*='view-transition-name']")) {
    const name = el.style.viewTransitionName
    if (!SHARED.includes(name)) continue
    const r = el.getBoundingClientRect()
    if (r.bottom <= 0 || r.top >= innerHeight) {
      unshared.set(el, name)
      el.style.viewTransitionName = "none"
    }
  }
}
// once the transition is over the names go back, for elements that outlive the page change
const reshare = () => {
  for (const [el, name] of unshared) if (el.isConnected && el.style.viewTransitionName === "none") el.style.viewTransitionName = name
  unshared.clear()
}

/**
 * `prepare` may return a promise for whatever the next page needs before it can paint (its code chunk), so a
 * view transition does not capture an empty page. It is given at most 400ms.
 * `settle` runs inside the transition, right after the route is committed, and resolves once the new page is
 * really in the document. A lazy page renders a tick after the commit even when its code is loaded; without
 * this the transition would capture an empty screen and miss the page's shared elements (its title).
 */
export function useRoute(opts?: { prepare?: (next: Route) => Promise<unknown> | void; settle?: () => Promise<unknown> | void }) {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash))
  const shown = useRef(route)
  const shownStep = useRef(0) // the history step of the page on screen
  const ticket = useRef(0)
  const seen = useRef("") // the history step last handled, as "count hash"
  const prepare = useRef(opts?.prepare)
  prepare.current = opts?.prepare
  const settle = useRef(opts?.settle)
  settle.current = opts?.settle

  // Put `next` on screen. `y` is where it should be scrolled: 0 for a new step, the remembered place for Back
  // and Forward, undefined to leave the scroll alone. The scroll moves inside the transition, after the old
  // page has been captured, so the outgoing page does not jump first.
  const commit = useCallback((next: Route, y?: number) => {
    const step = steps
    const paged = pageKey(shown.current) !== pageKey(next)
    const id = ++ticket.current
    // a new page is placed at once; only a move to the top inside one page (the next page of a table) is eased
    const place = () => scrollTo({ top: y, behavior: paged || y ? "instant" : "auto" })
    const apply = () => {
      if (paged) moved = true
      if (y === 0) place()
      shown.current = next
      shownStep.current = step
      setRoute(next)
    }
    // after the commit: wait for the page to be there, then return to a remembered place further down
    const land = async () => {
      await Promise.resolve(settle.current?.()).catch(() => {})
      if (!y) return
      await tallEnough(y)
      if (id === ticket.current) place()
    }
    const doc = document as TransitionDocument
    if (!paged || !doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply()
      if (y) void land()
      return
    }
    const ready = Promise.race([Promise.resolve(prepare.current?.(next)).catch(() => {}), new Promise((r) => setTimeout(r, 400))])
    void ready.then(() => {
      if (id !== ticket.current) return // a newer navigation has taken over
      offscreenUnshared()
      const t = doc.startViewTransition!(async () => {
        // a transition that was overtaken still has its callback called, possibly after the newer one's
        if (id !== ticket.current) return
        flushSync(apply)
        await land()
        offscreenUnshared()
      }) as { ready?: Promise<unknown>; finished?: Promise<unknown> } | undefined
      // an interrupted transition rejects these; the page itself has still updated
      t?.ready?.catch(() => {})
      t?.finished?.then(reshare, reshare)
    })
  }, [])

  useEffect(() => {
    const first = (history.state as { i?: number } | null)?.i
    if (first === undefined) history.replaceState({ i: 0 }, "")
    steps = first ?? 0
    shownStep.current = steps
    history.scrollRestoration = "manual"
    const sync = () => {
      const i = (history.state as { i?: number } | null)?.i
      // a link click, Back and Forward each fire popstate and hashchange: the second report of a step is not a new navigation
      if (i !== undefined && seen.current === `${i} ${location.hash}`) return
      scrolls.set(shownStep.current, scrollY)
      if (i === undefined) {
        // An entry with no count was made by a plain <a href="#/..."> or a typed address. Count it as a step
        // and start it at the top, the same as navigate() does.
        steps += 1
        history.replaceState({ i: steps }, "")
      } else steps = i
      seen.current = `${steps} ${location.hash}`
      commit(parseRoute(location.hash), i === undefined ? 0 : (scrolls.get(i) ?? 0))
    }
    addEventListener("popstate", sync)
    addEventListener("hashchange", sync)
    return () => {
      removeEventListener("popstate", sync)
      removeEventListener("hashchange", sync)
    }
  }, [commit])
  const navigate = useCallback(
    (next: Route, opts?: NavigateOptions) => {
      const hash = routeToHash(next)
      let top = false
      // While a transition is on its way the address already belongs to the next page. If the page still on
      // screen saves its own state now (a search field settling), it must not overwrite that address.
      if (opts?.replace && pageKey(next) === pageKey(shown.current) && pageKey(parseRoute(location.hash)) !== pageKey(shown.current)) return
      if (hash !== location.hash) {
        const i = (history.state as { i?: number } | null)?.i ?? 0
        if (opts?.replace) history.replaceState({ i }, "", hash)
        else {
          scrolls.set(shownStep.current, scrollY)
          steps = i + 1
          history.pushState({ i: steps }, "", hash)
          top = !opts?.keepScroll
        }
        seen.current = `${opts?.replace ? i : steps} ${location.hash}`
      }
      commit(next, top ? 0 : undefined)
    },
    [commit],
  )
  const back = useCallback(
    (fallback: Route) => {
      if (((history.state as { i?: number } | null)?.i ?? 0) > 0) history.back()
      else navigate(fallback, { replace: true })
    },
    [navigate],
  )
  return { route, navigate, back }
}

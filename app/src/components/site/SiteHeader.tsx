import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Popover } from "@base-ui/react/popover"
import { ChevronDownIcon, SearchIcon } from "lucide-react"
import { Mark } from "@/components/Brand"
import { NavMenu, SECTIONS, TALK_HREF, type SectionId } from "@/components/site/PrimaryNav"
import { cn } from "@/lib/utils"

/**
 * The one header for the landing page and every index page. App renders it once, outside the screen switch,
 * so it never remounts: moving between pages slides the current-section marker instead of redrawing the bar,
 * and the landing hero and the index read as one site.
 *
 * Three designs are kept side by side while one is being chosen (NAV_VARIANTS). In development, Alt+1, Alt+2
 * and Alt+3 switch between them; the choice is remembered in localStorage.
 */
export const NAV_VARIANTS = ["capsule", "bar", "command"] as const
export type NavVariant = (typeof NAV_VARIANTS)[number]
const KEY = "ciridae-nav"

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring"
const BLURB: Record<SectionId, string> = {
  index: "The whole index at a glance",
  companies: "Every scored company, searchable",
  firms: "PE firms and their portfolios",
  chart: "Durability against opportunity",
  "public-comps": "Public comparables by sector",
  methodology: "How the score works",
  essay: "The essay behind the index",
}

export function useNavVariant(): NavVariant {
  const [v, setV] = useState<NavVariant>(() => {
    try {
      const s = localStorage.getItem(KEY) as NavVariant | null
      if (s && NAV_VARIANTS.includes(s)) return s
    } catch {
      /* private mode: fall through to the default */
    }
    return "capsule"
  })
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const onKey = (e: KeyboardEvent) => {
      const n = e.altKey && !e.metaKey && !e.ctrlKey ? ["Digit1", "Digit2", "Digit3"].indexOf(e.code) : -1
      if (n < 0) return
      e.preventDefault()
      setV(NAV_VARIANTS[n])
      try {
        localStorage.setItem(KEY, NAV_VARIANTS[n])
      } catch {
        /* ignore */
      }
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [])
  return v
}

/**
 * The seven section links with two moving marks: one that rests on the current section and slides when the
 * page changes, and a fainter one that follows the pointer. Both are single elements positioned from the
 * link's own box, moved with a CSS transition.
 */
function Links({ current, mark, overlay, onIntent }: { current?: SectionId; mark: "pill" | "line"; overlay?: boolean; onIntent?: () => void }) {
  const row = useRef<HTMLUListElement>(null)
  // the current-section mark keeps its last box while no section is current (the landing page), so it can fade
  // out where it stood; `slide` is false when it is coming back from that state, so it fades in in place
  const [cur, setCur] = useState<{ x: number; w: number; slide: boolean } | null>(null)
  const wasOn = useRef(false)
  // the pointer highlight slides between links while it is showing, and appears in place when it was hidden
  const [hov, setHov] = useState<{ x: number; w: number; slide: boolean } | null>(null)
  const [hovOn, setHovOn] = useState(false)
  const [ready, setReady] = useState(false)

  const boxOf = (id: string) => {
    const r = row.current
    const el = r?.querySelector<HTMLElement>(`[data-id="${id}"]`)
    if (!r || !el) return null
    const a = r.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    return { x: b.left - a.left, w: b.width }
  }

  useLayoutEffect(() => {
    const measure = (slide = true) => {
      const b = current ? boxOf(current) : null
      if (b) setCur((c) => (c && c.x === b.x && c.w === b.w && c.slide === slide ? c : { ...b, slide }))
    }
    measure(wasOn.current)
    wasOn.current = !!current
    const ro = new ResizeObserver(() => measure())
    if (row.current) ro.observe(row.current)
    document.fonts?.ready.then(() => measure())
    return () => ro.disconnect()
  }, [current])
  useEffect(() => {
    // the marker appears in place the first time, and only slides after that
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const point = (id: string) => {
    const b = boxOf(id)
    if (!b) return
    setHov({ ...b, slide: hovOn })
    setHovOn(true)
    onIntent?.()
  }

  const move = "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease-out"
  return (
    <nav aria-label="Index sections" className="min-w-0">
      <ul ref={row} className="relative flex items-center" onPointerLeave={() => setHovOn(false)}>
        {/* pointer highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-0 h-8 rounded-full bg-white/[0.07] motion-reduce:transition-none!"
          data-testid="nav-hover-mark"
          style={{ width: hov?.w ?? 0, transform: `translate(${hov?.x ?? 0}px, -50%)`, opacity: hovOn ? 1 : 0, transition: hovOn && hov?.slide ? move : "opacity 160ms ease-out" }}
        />
        {/* current section */}
        <span
          aria-hidden="true"
          data-testid="nav-current-mark"
          className={cn(
            "pointer-events-none absolute left-0 motion-reduce:transition-none!",
            mark === "pill" ? "top-1/2 h-8 rounded-full bg-white/[0.12] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" : "-bottom-[13px] h-px bg-white",
          )}
          style={{
            width: mark === "pill" ? (cur?.w ?? 0) : Math.max((cur?.w ?? 0) - 20, 0),
            transform: mark === "pill" ? `translate(${cur?.x ?? 0}px, -50%)` : `translateX(${(cur?.x ?? 0) + 10}px)`,
            opacity: current && cur ? 1 : 0,
            transition: !ready ? "none" : cur?.slide ? move : "opacity 160ms ease-out",
          }}
        />
        {SECTIONS.map((s) => {
          const on = s.id === current
          return (
            <li key={s.id}>
              <a
                href={s.href}
                data-id={s.id}
                data-testid={`nav-${s.id}`}
                aria-current={on ? "page" : undefined}
                onPointerEnter={() => point(s.id)}
                onFocus={() => point(s.id)}
                onBlur={() => setHovOn(false)}
                className={cn(
                  "relative block rounded-full px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors duration-150",
                  FOCUS,
                  on ? "text-white" : overlay ? "text-white/80 hover:text-white" : "text-muted-foreground hover:text-white",
                  overlay && "[text-shadow:0_0_14px_rgba(0,0,0,0.9),0_1px_2px_rgba(0,0,0,0.8)]",
                )}
              >
                {s.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function BrandLink({ onHome, home }: { onHome: () => void; home: boolean }) {
  return (
    <a
      href="#/"
      onClick={(e) => {
        e.preventDefault()
        onHome()
      }}
      aria-label="Ciridae, back to start"
      data-testid="site-brand"
      className={cn("flex shrink-0 items-center gap-2.5 rounded-full text-lg font-semibold tracking-tight text-white", FOCUS)}
    >
      {/* off the landing page this mark is the hero logo's other end: the route transition flies one into the other */}
      <span className="inline-flex" style={home ? undefined : { viewTransitionName: "brand-mark" }}>
        <Mark />
      </span>
      Ciridae
    </a>
  )
}

function SearchButton({ onSearch, children, className }: { onSearch: () => void; children?: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onSearch} data-testid="site-search" aria-label="Look up a company" className={cn("press flex items-center gap-2 rounded-full text-[13px] text-muted-foreground transition-colors hover:text-white", FOCUS, className)}>
      <SearchIcon className="size-[15px] shrink-0" />
      {children}
    </button>
  )
}

const Talk = ({ className }: { className?: string }) => (
  <a href={TALK_HREF} data-testid="site-talk" className={cn("press hidden h-8 shrink-0 items-center rounded-full bg-white px-3.5 text-[13px] font-medium text-black transition-colors hover:bg-white/85 lg:inline-flex", FOCUS, className)}>
    Talk to Ciridae
  </a>
)

/** `onIntent` fires when the pointer or focus reaches a section link: the place to fetch the pages' code early. */
type Props = { current?: SectionId; home: boolean; variant: NavVariant; onHome: () => void; onSearch: () => void; onIntent?: () => void }

export function SiteHeader({ current, home, variant, onHome, onSearch, onIntent }: Props) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(scrollY > 8)
    on()
    addEventListener("scroll", on, { passive: true })
    return () => removeEventListener("scroll", on)
  }, [])
  // over the hero the bar is clear; it gains its backing once the page scrolls or on any index page
  const solid = !home || scrolled
  // On the landing page the bar lines up with the hero's full-width gutter; on index pages with their 1240px
  // frame. The change between the two is eased, so the brand glides across instead of jumping.
  const frame = cn("mx-auto w-full transition-[max-width,padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", home ? "max-w-full px-4 min-[901px]:px-10" : "max-w-[1240px] px-4 sm:px-8")

  if (variant === "capsule") {
    // As wide as the window, scrollbar included, so the centered pill does not shift sideways when a page
    // that scrolls replaces one that does not (the landing page).
    return (
      <header data-testid="site-header" data-variant={variant} style={{ viewTransitionName: "site-header" }} className={cn("fixed top-0 left-0 z-40 flex h-14 w-screen items-center justify-center px-3", !scrolled && "pointer-events-none")}>
        {/* The pill floats over a clear strip while the page is at the top. Once the page moves, the strip turns
            solid, so nothing scrolls into view around the pill and sticky rows meet a clean edge at 56px. */}
        <div aria-hidden="true" data-testid="site-header-backing" className={cn("absolute inset-0 bg-black transition-opacity duration-200 motion-reduce:transition-none", scrolled ? "opacity-100" : "opacity-0")} />
        <div className="pointer-events-auto relative flex h-11 max-w-full items-center gap-1 rounded-full border border-white/10 bg-[#0b0c0e]/70 pr-1.5 pl-4 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl backdrop-saturate-150">
          <BrandLink onHome={onHome} home={home} />
          <span aria-hidden="true" className="mx-2.5 hidden h-4 w-px bg-white/12 lg:block" />
          <div className="hidden lg:block">
            <Links current={current} mark="pill" onIntent={onIntent} />
          </div>
          <span aria-hidden="true" className="mx-1.5 hidden h-4 w-px bg-white/12 lg:block" />
          <SearchButton onSearch={onSearch} className="ml-auto size-8 justify-center hover:bg-white/[0.07] max-lg:ml-3" />
          <Talk />
          <NavMenu current={current} className="size-8 border-0 lg:hidden" />
        </div>
      </header>
    )
  }

  if (variant === "command") {
    return (
      <header
        data-testid="site-header"
        data-variant={variant}
        style={{ viewTransitionName: "site-header" }}
        className={cn("fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-200", solid ? "border-[var(--hairline)] bg-black/85 backdrop-blur-xl backdrop-saturate-150" : "border-transparent")}
      >
        <div className={cn(frame, "flex h-14 items-center gap-3")}>
          <BrandLink onHome={onHome} home={home} />
          <Popover.Root>
            <Popover.Trigger data-testid="nav-browse" onPointerEnter={onIntent} onFocus={onIntent} className={cn("press ml-2 hidden h-9 items-center gap-1.5 rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-white data-[popup-open]:bg-white/[0.06] data-[popup-open]:text-white lg:flex", FOCUS)}>
              {current ? SECTIONS.find((s) => s.id === current)?.label : "Browse the index"}
              <ChevronDownIcon className="size-3.5 transition-transform duration-200 [[data-popup-open]>&]:rotate-180" />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner side="bottom" align="start" sideOffset={10} className="z-50">
                <Popover.Popup className="w-[340px] origin-[var(--transform-origin)] rounded-2xl border border-white/10 bg-[#0c0d10]/95 p-1.5 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-[opacity,transform] duration-200 ease-out outline-none data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0">
                  <ul>
                    {SECTIONS.map((s) => (
                      <li key={s.id}>
                        <Popover.Close
                          render={<a href={s.href} />}
                          nativeButton={false}
                          data-testid={`browse-${s.id}`}
                          aria-current={s.id === current ? "page" : undefined}
                          className={cn("press flex items-baseline justify-between gap-4 rounded-xl px-3 py-2.5 hover:bg-white/[0.06]", FOCUS)}
                        >
                          <span className={cn("text-[15px]", s.id === current ? "font-medium text-white" : "text-[#d5d9e2]")}>{s.label}</span>
                          <span className="text-[13px] text-muted-foreground">{BLURB[s.id]}</span>
                        </Popover.Close>
                      </li>
                    ))}
                  </ul>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
          <SearchButton onSearch={onSearch} className="mx-auto h-9 w-full max-w-[460px] border border-[var(--line)] bg-white/[0.03] px-3.5 hover:border-white/25 max-sm:mr-0 max-sm:ml-auto max-sm:size-9 max-sm:justify-center max-sm:px-0 sm:ml-4">
            <span className="hidden flex-1 text-left sm:inline">Look up a company</span>
            <kbd className="hidden rounded border border-[var(--line)] px-1.5 font-sans text-[11px] leading-[18px] sm:inline">/</kbd>
          </SearchButton>
          <Talk className="h-9 px-4" />
          <NavMenu current={current} className="lg:hidden" />
        </div>
      </header>
    )
  }

  return (
    <header
      data-testid="site-header"
      data-variant={variant}
      style={{ viewTransitionName: "site-header" }}
      className={cn("fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color,backdrop-filter] duration-200", solid ? "border-[var(--hairline)] bg-black/85 backdrop-blur-xl backdrop-saturate-150" : "border-transparent")}
    >
      <div className={cn(frame, "flex h-14 items-center gap-3 lg:gap-5")}>
        <BrandLink onHome={onHome} home={home} />
        <div className="hidden lg:block">
          <Links current={current} mark="line" overlay={!solid} onIntent={onIntent} />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <SearchButton onSearch={onSearch} className="h-9 border border-[var(--line)] px-3 sm:px-3.5">
            <span className="hidden sm:inline lg:hidden xl:inline">Look up a company</span>
            <kbd className="ml-1 hidden rounded border border-[var(--line)] px-1.5 font-sans text-[11px] leading-[18px] xl:inline">/</kbd>
          </SearchButton>
          <Talk className="h-9 px-4" />
          <NavMenu current={current} className="lg:hidden" />
        </div>
      </div>
    </header>
  )
}

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react"
import { cn } from "@/lib/utils"

export type Chapter = {
  id: string
  label: string
  /** Shown before the label, for numbered chapters. */
  number?: string
  /** Starts a new group in the list: a small label above this item. */
  group?: string
}

const HEADER = 56 // the sticky site header

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches

/** How far below the top of the window a chapter heading stops: under the site header and, on phones, the chapter rail. */
function stopLine(): number {
  const rail = document.querySelector<HTMLElement>("[data-chapter-rail]")
  const railHeight = rail && rail.offsetParent !== null ? rail.getBoundingClientRect().height : 0
  return HEADER + railHeight + 24
}

function scrollToChapter(id: string, behavior: ScrollBehavior) {
  const el = document.getElementById(id)
  if (!el) return
  scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - stopLine()), behavior })
}

/**
 * Scroll-spy for a long page with a chapter nav, with the open chapter kept in the URL.
 * `s` is the chapter id from the route query; `write` puts one back (null for the first chapter, the default).
 * The approach follows the result page's section rail: after a click the spy stays out of it until the page has
 * really stopped, so the highlight goes straight to the clicked chapter and stays there.
 * The URL is only rewritten once scrolling has settled, so a re-render never lands in the middle of a scroll.
 */
export function useChapters(chapters: Chapter[], s: string | undefined, write: (id: string | null) => void, ready = true) {
  const first = chapters[0]?.id ?? ""
  const ids = chapters.map((c) => c.id).join("|")
  const known = (id: string | undefined): id is string => !!id && chapters.some((c) => c.id === id)
  const [active, setActive] = useState(known(s) ? s : first)
  const locked = useRef(false) // true while a click-jump is scrolling the page
  const follow = useRef(0)
  const spyRef = useRef<() => void>(() => {})
  const seen = useRef(s) // the value of `s` this hook last read or wrote
  const placed = useRef(false) // the first jump to a linked chapter has happened
  const writeRef = useRef(write)
  writeRef.current = write

  useEffect(() => {
    if (!ready) return
    // a link to a chapter opens at that chapter, with no travel from the top
    if (!placed.current) {
      placed.current = true
      if (known(seen.current) && seen.current !== first) scrollToChapter(seen.current, "instant")
    }
    let raf = 0
    const spy = () => {
      raf = 0
      if (locked.current) return
      // a chapter counts as current once its heading passes the top third of the screen
      const line = innerHeight / 3
      let current = first
      for (const c of chapters) {
        const el = document.getElementById(c.id)
        if (el && el.getBoundingClientRect().top <= line) current = c.id
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = chapters[chapters.length - 1]?.id ?? current
      setActive(current)
    }
    spyRef.current = spy
    const onScroll = () => {
      if (!locked.current && !raf) raf = requestAnimationFrame(spy)
    }
    // the reader took over mid-jump: follow them again
    const takeOver = () => {
      if (!locked.current) return
      locked.current = false
      cancelAnimationFrame(follow.current)
    }
    spy()
    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onScroll)
    addEventListener("wheel", takeOver, { passive: true })
    addEventListener("touchmove", takeOver, { passive: true })
    addEventListener("keydown", takeOver)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(follow.current)
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", onScroll)
      removeEventListener("wheel", takeOver)
      removeEventListener("touchmove", takeOver)
      removeEventListener("keydown", takeOver)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids, ready])

  // `s` changed from outside (Back, Forward, a plain link to another chapter): go there
  useEffect(() => {
    if (s === seen.current) return
    seen.current = s
    if (!placed.current) return
    const id = known(s) ? s : first
    locked.current = false
    setActive(id)
    scrollToChapter(id, "instant")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s])

  // keep the URL on the chapter being read, written only after the page has come to rest
  useEffect(() => {
    if (!placed.current) return
    let timer = 0
    const settle = () => {
      if (locked.current) {
        timer = window.setTimeout(settle, 200)
        return
      }
      const next = active === first ? undefined : active
      if (next === (known(seen.current) && seen.current !== first ? seen.current : undefined)) return
      seen.current = next
      writeRef.current(next ?? null)
    }
    timer = window.setTimeout(settle, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  const jump = useCallback((id: string) => {
    locked.current = true
    setActive(id)
    scrollToChapter(id, still() ? "instant" : "smooth")
    // Hand back to the scroll-spy only when the page has really stopped, checked once per frame against the
    // actual scroll position. If the page never moves (already there), give up after a second.
    cancelAnimationFrame(follow.current)
    const start = performance.now()
    let lastY = scrollY
    let lastMove = 0
    const watch = () => {
      if (!locked.current) return
      const now = performance.now()
      if (scrollY !== lastY) {
        lastY = scrollY
        lastMove = now
      }
      if (lastMove ? now - lastMove > 160 : now - start > 1000) {
        locked.current = false
        spyRef.current()
        return
      }
      follow.current = requestAnimationFrame(watch)
    }
    follow.current = requestAnimationFrame(watch)
  }, [])

  return { active, jump }
}

type NavProps = {
  chapters: Chapter[]
  active: string
  onJump: (id: string) => void
  /** A real link for each chapter, so it can be copied or opened in a new tab. */
  hrefFor: (id: string) => string
  /** Accessible name: "Chapters", "On this page". */
  label: string
}

const plainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

/**
 * How far through the page the reader is, as a chapter index and a 0 to 1 share of that chapter, measured at the
 * same line the scroll-spy uses. It calls back once per frame while scrolling and holds no React state, so a
 * progress line can follow the page without re-rendering anything.
 */
function useReadingProgress(chapters: Chapter[], onChange: (index: number, share: number) => void) {
  const ids = chapters.map((c) => c.id).join("|")
  const cb = useRef(onChange)
  cb.current = onChange
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const line = innerHeight / 3
      const tops = chapters.map((c) => document.getElementById(c.id)?.getBoundingClientRect().top ?? Infinity)
      let index = 0
      tops.forEach((t, i) => {
        if (t <= line) index = i
      })
      const end = index + 1 < tops.length ? tops[index + 1] : document.documentElement.scrollHeight - scrollY
      const span = end - tops[index]
      cb.current(index, span > 0 ? Math.max(0, Math.min(1, (line - tops[index]) / span)) : 0)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    const settle = window.setTimeout(read, 600) // once more after late content has taken its height
    addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", onScroll)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(settle)
      removeEventListener("scroll", onScroll)
      removeEventListener("resize", onScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])
}

/**
 * Desktop: a vertical list that stays in view beside the text. The rule down its left edge fills in white as the
 * page is read, down to the reader's place inside the current chapter.
 */
export function ChapterList({ chapters, active, onJump, hrefFor, label, footer }: NavProps & { footer?: ReactNode }) {
  const list = useRef<HTMLOListElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  useReadingProgress(chapters, (index, share) => {
    const el = list.current?.querySelector<HTMLElement>(`[data-id="${chapters[index]?.id}"]`)
    const box = list.current
    if (!el || !box || !fill.current || !box.offsetHeight) return
    fill.current.style.transform = `scaleY(${((el.offsetTop + share * el.offsetHeight) / box.offsetHeight).toFixed(4)})`
  })
  const numbered = chapters.some((c) => c.number)
  return (
    <nav aria-label={label} data-testid="chapter-list" data-active={active}>
      <ol ref={list} className="relative border-l border-[var(--hairline)]">
        {chapters.map((c) => (
          <li key={c.id}>
            {c.group && <p className="pt-5 pb-1.5 pl-4 text-[12px] text-muted-foreground/70">{c.group}</p>}
            <a
              href={hrefFor(c.id)}
              data-id={c.id}
              data-testid={`chapter-${c.id}`}
              aria-current={active === c.id ? "location" : undefined}
              onClick={(e) => {
                if (!plainClick(e)) return
                e.preventDefault()
                onJump(c.id)
              }}
              className={cn("flex gap-2.5 rounded-r-md py-[7px] pr-2 pl-4 text-[13px] leading-snug outline-none transition-colors duration-200 hover:text-white focus-visible:ring-2 focus-visible:ring-ring", active === c.id ? "text-white" : "text-muted-foreground")}
            >
              {numbered && <span className="w-3 shrink-0 tabular-nums opacity-60">{c.number}</span>}
              <span className="min-w-0">{c.label}</span>
            </a>
          </li>
        ))}
        <span ref={fill} aria-hidden="true" data-testid="chapter-progress" className="pointer-events-none absolute inset-y-0 -left-px w-px origin-top bg-white" style={{ transform: "scaleY(0)" }} />
      </ol>
      {footer && <div className="mt-6 pl-4">{footer}</div>}
    </nav>
  )
}

/**
 * Phones and tablets: a rail under the site header that scrolls sideways, with the current chapter in white.
 * The line along its lower edge fills as the page is read.
 */
export function ChapterRail({ chapters, active, onJump, hrefFor, label }: NavProps) {
  const scroller = useRef<HTMLElement>(null)
  const fill = useRef<HTMLSpanElement>(null)
  const firstRun = useRef(true)
  useReadingProgress(chapters, (index, share) => {
    if (fill.current) fill.current.style.transform = `scaleX(${((index + share) / chapters.length).toFixed(4)})`
  })

  // keep the current chapter in view inside the rail
  useEffect(() => {
    const rail = scroller.current
    const el = rail?.querySelector<HTMLElement>(`[data-id="${active}"]`)
    if (!rail || !el || rail.scrollWidth <= rail.clientWidth) return
    rail.scrollTo({ left: el.offsetLeft - (rail.clientWidth - el.offsetWidth) / 2, behavior: firstRun.current || still() ? "instant" : "smooth" })
    firstRun.current = false
  }, [active])

  return (
    <div className="relative">
      <nav ref={scroller} aria-label={label} data-chapter-rail="" data-testid="chapter-rail" data-active={active} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max items-stretch gap-6">
          {chapters.map((c) => (
            <a
              key={c.id}
              href={hrefFor(c.id)}
              data-id={c.id}
              aria-current={active === c.id ? "location" : undefined}
              onClick={(e) => {
                if (!plainClick(e)) return
                e.preventDefault()
                onJump(c.id)
              }}
              className={cn("flex h-11 items-center gap-1.5 text-[13px] whitespace-nowrap outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", active === c.id ? "text-white" : "text-muted-foreground")}
            >
              {c.number && <span className="tabular-nums opacity-60">{c.number}</span>}
              {c.label}
            </a>
          ))}
        </div>
      </nav>
      <span ref={fill} aria-hidden="true" className="pointer-events-none absolute -inset-x-4 -bottom-px h-px origin-left bg-white/70 sm:-inset-x-8" style={{ transform: "scaleX(0)" }} />
    </div>
  )
}

/**
 * Two columns from 1024px: the chapter list on the left, staying in view, and the text in a reading column.
 * Below that the list becomes a rail stuck under the site header.
 */
export function ReportLayout({ nav, footer, children }: { nav: NavProps; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-x-20" data-testid="report-layout">
      <div className="sticky top-14 z-30 -mx-4 border-b border-[var(--hairline)] bg-black/85 px-4 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:hidden">
        <ChapterRail {...nav} />
      </div>
      <aside className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100svh-7.5rem)] overflow-y-auto pb-4">
          <ChapterList {...nav} footer={footer} />
        </div>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

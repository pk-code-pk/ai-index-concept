import { useEffect, useLayoutEffect, useRef, useState } from "react"

export type NavItem = { id: string; label: string }

const PILL = "shrink-0 rounded-full px-3 py-1.5 text-[13px] whitespace-nowrap max-[360px]:px-2.5 max-[360px]:text-[12px] sm:px-3.5"

// Section rail for the long result page: a row of buttons that jump to each part.
//
// The highlight is one white layer (white buttons, black labels) cut down to the current button by clip-path.
// Changing part is a single CSS transition of that cut, so the highlight slides from button to button and can
// never show two buttons half lit. After a click it goes straight to the clicked button and stays there until
// the page has stopped scrolling. How far down the page the reader is is shown separately, by ScrollProgress.
export function SectionNav({ items, onActive }: { items: NavItem[]; onActive?: (id: string) => void }) {
  const [active, setActive] = useState(items[0]?.id ?? "")
  const [clip, setClip] = useState<string | null>(null)
  const [ready, setReady] = useState(false) // no transition for the very first placement
  const rail = useRef<HTMLElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const locked = useRef(false) // true while a click-jump is scrolling the page
  const follow = useRef(0)
  const spyRef = useRef<() => void>(() => {})
  const ids = items.map((i) => i.id).join("|")

  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      if (locked.current || !items.length) return
      // a part becomes current when its heading passes the top third of the screen
      const line = innerHeight / 3
      let i = 0
      for (let k = 0; k < items.length; k++) {
        const el = document.getElementById(items[k].id)
        if (el && el.getBoundingClientRect().top <= line) i = k
      }
      // a short last part may never reach the line: the end of the page still selects it
      if (document.documentElement.scrollHeight - innerHeight - scrollY < 4) i = items.length - 1
      setActive(items[i].id)
    }
    spyRef.current = update
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    // the reader took over mid-jump: follow them again
    const takeOver = () => {
      if (!locked.current) return
      locked.current = false
      cancelAnimationFrame(follow.current)
      queue()
    }
    update()
    addEventListener("scroll", queue, { passive: true })
    addEventListener("resize", queue)
    addEventListener("wheel", takeOver, { passive: true })
    addEventListener("touchmove", takeOver, { passive: true })
    addEventListener("keydown", takeOver)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(follow.current)
      removeEventListener("scroll", queue)
      removeEventListener("resize", queue)
      removeEventListener("wheel", takeOver)
      removeEventListener("touchmove", takeOver)
      removeEventListener("keydown", takeOver)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])

  useEffect(() => onActive?.(active), [active, onActive])

  // cut the white layer down to the current button; re-measure when fonts load or the row resizes
  useLayoutEffect(() => {
    const measure = () => {
      const r = row.current
      const el = r?.querySelector<HTMLElement>(`button[data-id="${active}"]`)
      if (!r || !el) return
      // exact, fractional edges: whole-pixel offsets can land the cut 1px past the row and chop its round end
      const a = r.getBoundingClientRect()
      const b = el.getBoundingClientRect()
      const px = (v: number) => `${Math.max(0, v).toFixed(2)}px`
      setClip(`inset(0px ${px(a.right - b.right)} 0px ${px(b.left - a.left)} round 999px)`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (row.current) ro.observe(row.current)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [active, ids])

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // keep the current button in view when the rail itself scrolls sideways on a narrow phone
  useEffect(() => {
    const box = rail.current
    const el = row.current?.querySelector<HTMLElement>(`button[data-id="${active}"]`)
    if (box && el && box.scrollWidth > box.clientWidth) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: "smooth" })
  }, [active])

  const go = (id: string) => {
    locked.current = true
    setActive(id)
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
    // Hand back to the scroll only when the page has really stopped, checked once per frame against the actual
    // scroll position. If the page never moves (already there), give up after a second.
    cancelAnimationFrame(follow.current)
    const start = performance.now()
    let lastY = scrollY
    let lastMove = 0 // 0 until the page first moves
    const watch = () => {
      if (!locked.current) return
      const now = performance.now()
      if (scrollY !== lastY) {
        lastY = scrollY
        lastMove = now
      }
      const stopped = lastMove ? now - lastMove > 160 : now - start > 1000
      if (stopped) {
        locked.current = false
        spyRef.current()
        return
      }
      follow.current = requestAnimationFrame(watch)
    }
    follow.current = requestAnimationFrame(watch)
  }

  return (
    <nav ref={rail} aria-label="Parts of this result" data-testid="section-nav" data-active={active} className="no-scrollbar w-full max-w-full overflow-x-auto md:w-auto">
      <div className="relative w-max">
        <div ref={row} className="relative flex items-center gap-1.5">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              data-id={it.id}
              data-testid={`nav-${it.id}`}
              aria-current={active === it.id ? "true" : undefined}
              onClick={() => go(it.id)}
              className={`${PILL} bg-white/[0.04] text-white/60 inset-ring inset-ring-white/[0.12] outline-none transition-colors duration-150 hover:bg-white/[0.08] hover:text-white focus-visible:ring-2 focus-visible:ring-ring`}
            >
              {it.label}
            </button>
          ))}
          {clip && (
            <div
              aria-hidden="true"
              data-testid="section-pill"
              className="pointer-events-none absolute inset-0 flex items-center gap-1.5 bg-white will-change-[clip-path] motion-reduce:transition-none!"
              style={{ clipPath: clip, transition: ready ? "clip-path 260ms cubic-bezier(0.22, 1, 0.36, 1)" : "none" }}
            >
              {items.map((it) => (
                <span key={it.id} className={`${PILL} text-black`}>
                  {it.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

/**
 * How far down the page the reader is: one thin line across the full width of the header's bottom edge.
 * Written straight to the element once per frame and eased, so a big flick of the wheel reads as a glide.
 */
export function ScrollProgress() {
  const fill = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    let glide = 0
    let target = 0
    let shown = -1
    let last = 0
    const ease = (now: number) => {
      glide = 0
      const dt = Math.min(64, now - last)
      last = now
      shown += (target - shown) * (1 - Math.exp(-dt / 110))
      if (Math.abs(target - shown) < 0.0005) shown = target
      if (fill.current) fill.current.style.transform = `scaleX(${shown})`
      if (shown !== target) glide = requestAnimationFrame(ease)
    }
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - innerHeight
      target = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0
      if (shown < 0) shown = target
      if (!glide) {
        last = performance.now()
        glide = requestAnimationFrame(ease)
      }
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    const ro = new ResizeObserver(queue)
    ro.observe(document.body) // the page grows as charts and data arrive
    addEventListener("scroll", queue, { passive: true })
    addEventListener("resize", queue)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(glide)
      ro.disconnect()
      removeEventListener("scroll", queue)
      removeEventListener("resize", queue)
    }
  }, [])
  return (
    <div aria-hidden="true" data-testid="scroll-progress" className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden">
      <div ref={fill} className="h-full origin-left bg-white will-change-transform" style={{ transform: "scaleX(0)" }} />
    </div>
  )
}

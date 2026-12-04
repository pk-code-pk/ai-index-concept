import { useLayoutEffect, useRef, type RefObject } from "react"

/**
 * Moves table rows to their new places instead of swapping them, when the order changes (a sort, a search).
 * The table itself is rendered as usual: after each change of `order` this measures where every row landed,
 * compares it with where the same row was, and plays the difference as a transform that eases out to zero.
 * Rows are matched by the link in their first cells. A row that would cross most of a screen settles in from a
 * short step instead of streaking across the page, and a row that was not in the table before (a cleared
 * search) fades up. Rows outside the viewport are skipped.
 * All measuring happens before any animation starts, the motion is transform and opacity only, and nothing
 * plays under reduced motion.
 */
export function useFlipRows(root: RefObject<HTMLElement | null>, order: string) {
  const before = useRef(new Map<string, number>())
  const lastOrder = useRef<string | null>(null)
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const base = el.getBoundingClientRect().top
    const after = new Map<string, number>()
    const play = lastOrder.current !== null && lastOrder.current !== order && before.current.size > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches
    const screen = innerHeight
    const moves: [HTMLElement, number | null][] = []
    for (const tr of el.querySelectorAll<HTMLElement>("tr[data-testid=table-row]")) {
      const key = tr.querySelector("a")?.getAttribute("href")
      if (!key) continue
      const rect = tr.getBoundingClientRect()
      const top = rect.top - base
      after.set(key, top)
      if (!play || rect.bottom < 0 || rect.top > screen) continue
      const was = before.current.get(key)
      moves.push([tr, was === undefined ? null : was - top])
    }
    // a row that has to cross most of a screen does not make the trip: it settles in from a short step in the
    // direction it came from, already partly visible, so the table is never blank
    const far = screen * 0.85
    const ease = "cubic-bezier(0.16, 1, 0.3, 1)"
    for (const [tr, dy] of moves) {
      if (dy === null) tr.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: 320, easing: "ease-out" })
      else if (Math.abs(dy) > far) tr.animate([{ transform: `translateY(${Math.sign(dy) * 18}px)`, opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 380, easing: ease })
      else if (Math.abs(dy) >= 1) tr.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 520, easing: ease })
    }
    before.current = after
    lastOrder.current = order
  }, [root, order])
}

import type { MouseEvent, ReactNode } from "react"

// Hash links would collide with the hash router, so footnote markers and back links move by script:
// the target scrolls into view under the sticky header and takes focus.
function goTo(e: MouseEvent, id: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  const el = document.getElementById(id)
  if (!el) return
  const calm = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches
  el.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "center" })
  el.focus({ preventScroll: true })
}

/** A superscript marker that leads to note `n` in the list at the foot of the page. */
export function Fn({ n, href }: { n: number; href: string }) {
  return (
    <sup className="text-[0.72em] leading-none">
      <a id={`fn-ref-${n}`} href={href} onClick={(e) => goTo(e, `fn-${n}`)} aria-label={`Note ${n}`} data-testid={`fn-ref-${n}`} className="rounded-sm pl-px text-[#c9cfda] tabular-nums no-underline outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring">
        {n}
      </a>
    </sup>
  )
}

/** The numbered notes. Each one can be reached from its marker and leads back to it. */
export function FootnoteList({ notes, href }: { notes: ReactNode[]; href: string }) {
  return (
    <ol className="space-y-4" data-testid="footnotes">
      {notes.map((note, i) => (
        <li key={i} id={`fn-${i + 1}`} tabIndex={-1} className="flex scroll-mt-28 gap-3 rounded-md text-sm leading-relaxed text-[#aab1bf] outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">{i + 1}</span>
          <span className="min-w-0">
            {note}{" "}
            <a href={href} onClick={(e) => goTo(e, `fn-ref-${i + 1}`)} aria-label={`Back to where note ${i + 1} is cited`} className="rounded-sm text-muted-foreground underline decoration-white/20 underline-offset-4 outline-none hover:text-white focus-visible:ring-2 focus-visible:ring-ring">
              Back
            </a>
          </span>
        </li>
      ))}
    </ol>
  )
}

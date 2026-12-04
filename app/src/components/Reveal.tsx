import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

// Fades and lifts its content once, the first time it scrolls into view. Anything already on screen
// when it mounts is shown at once, so the first screenful never animates in.
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<"instant" | "waiting" | "in">("instant")
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === "undefined") return
    if (el.getBoundingClientRect().top < innerHeight) return
    setState("waiting")
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("in")
          io.disconnect()
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} data-reveal={state} style={state === "in" ? { transitionDelay: `${delay}ms` } : undefined} className={cn("reveal-on-scroll", className)}>
      {children}
    </div>
  )
}

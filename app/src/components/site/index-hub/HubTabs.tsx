import { useEffect, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Tabs } from "@base-ui/react/tabs"

export type HubTab<T extends string> = { value: T; label: string }

/**
 * The hub's section tabs. The open tab comes from the route query, so every tab is a link and Back steps through
 * them. The bar sticks under the site header. Switching tabs while it is stuck brings the new section's top up to
 * the bar in one step (no scroll animation), so a short section never leaves the reader looking at the footer.
 */
export function HubTabs<T extends string>({ value, tabs, onChange, children }: { value: T; tabs: readonly HubTab<T>[]; onChange: (next: T) => void; children: ReactNode }) {
  const mark = useRef<HTMLDivElement>(null)
  // True while the bar is pinned under the site header. The header floats over the page, so while pinned the bar
  // also blacks out the strip behind the header: section text scrolling up must not show through around it.
  const [pinned, setPinned] = useState(false)
  useEffect(() => {
    const el = mark.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(([e]) => setPinned(!e.isIntersecting && e.boundingClientRect.top < 60), { rootMargin: "-57px 0px 0px 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const change = (next: T) => {
    if (next === value) return
    const el = mark.current
    const stuck = el ? el.getBoundingClientRect().top < 56 : false
    onChange(next)
    if (el && stuck) requestAnimationFrame(() => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 56, behavior: "instant" }))
  }
  return (
    <Tabs.Root value={value} onValueChange={(next) => change(next as T)} data-testid="hub-tabs" data-active={value}>
      <div ref={mark} aria-hidden="true" />
      <div className={cn("sticky top-14 z-30 -mx-4 bg-black px-4 sm:-mx-8 sm:px-8", pinned && "before:absolute before:inset-x-0 before:bottom-full before:h-14 before:bg-black")} data-pinned={pinned}>
        <Tabs.List aria-label="Sections of the index" className="relative flex gap-6 overflow-x-auto border-b border-[var(--hairline)] [scrollbar-width:none] sm:gap-8">
          {tabs.map((t) => (
            <Tabs.Tab
              key={t.value}
              value={t.value}
              data-testid={`tab-${t.value}`}
              className="h-12 shrink-0 cursor-pointer rounded-sm text-[15px] whitespace-nowrap text-muted-foreground outline-none transition-colors duration-150 hover:text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[active]:text-white"
            >
              {t.label}
            </Tabs.Tab>
          ))}
          <Tabs.Indicator className="absolute bottom-0 left-0 h-px w-(--active-tab-width) translate-x-(--active-tab-left) bg-white transition-[translate,width] duration-200 ease-out motion-reduce:transition-none" />
        </Tabs.List>
      </div>
      <Tabs.Panel value={value} key={value} className="screen outline-none" data-testid={`panel-${value}`}>
        {children}
      </Tabs.Panel>
    </Tabs.Root>
  )
}

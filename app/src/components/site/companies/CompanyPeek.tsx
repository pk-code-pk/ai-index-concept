import { useEffect, useRef, useState, type RefObject } from "react"
import { CornerDownLeftIcon } from "lucide-react"
import { scoreText } from "@/components/site"
import { QuadMark } from "@/components/site/companies/quad"
import { SUB_CODES, useSiteData, type SiteCompany } from "@/lib/site-data"
import { cn } from "@/lib/utils"

// The explorer as a keyboard and pointer tool. One row is "current": the one under the pointer, the one focused
// with Tab, or the one reached with J and K (or the arrow keys). A bar at the bottom of the window reads that
// company out, its two scores against the index medians and Ciridae's nine ratings as a small profile, so a
// list can be scanned without opening every page. Enter opens the current row.
//
// The bar never moves: it fades up once and after that only its contents change, with the meters sliding to
// the next company's values (transform only). The current row is marked by one style rule, so moving through
// 50 rows never re-renders the table. Shown from 1024px on devices with a pointer; on a phone a tap opens the
// company and there is nothing to hover.

type Props = {
  /** The element that holds the table. Rows are found by their link, the same way the table opens them. */
  root: RefObject<HTMLElement | null>
  lookup: (href: string) => SiteCompany | undefined
  medD: number
  medO: number
}

const rowsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLTableRowElement>("tr[data-testid=table-row]")]
const hrefOf = (tr: Element | null | undefined) => tr?.querySelector("a")?.getAttribute("href") ?? null
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || !!t.closest("[role=dialog],[role=listbox],[role=menu]"))

function Meter({ label, value, median }: { label: string; value: number | null; median: number }) {
  return (
    <div className="w-[104px]">
      <p className="flex items-baseline justify-between text-[12px] text-muted-foreground">
        {label}
        <span className="text-[15px] font-medium text-white tabular-nums">{value ?? ""}</span>
      </p>
      <div className="relative mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
        <span className="absolute inset-0 origin-left rounded-full bg-white transition-transform duration-200 ease-out motion-reduce:transition-none" style={{ transform: `scaleX(${(value ?? 0) / 100})` }} />
      </div>
      <span aria-hidden="true" className="relative -mt-2 block h-3">
        <span className="absolute top-0 h-3 w-px bg-[#8d95a5]" style={{ left: `${median}%` }} />
      </span>
    </div>
  )
}

export function CompanyPeek({ root, lookup, medD, medO }: Props) {
  const [current, setCurrent] = useState<{ href: string; by: "pointer" | "keys" } | null>(null)
  const [last, setLast] = useState<SiteCompany | null>(null) // kept while the bar fades out
  const [capable, setCapable] = useState(false)
  const mark = useRef<HTMLStyleElement>(null)
  const state = useRef(current)
  state.current = current
  const company = current ? lookup(current.href) : undefined
  const subs = useSiteData("subscores", !!current)
  if (company && company !== last) setLast(company)

  useEffect(() => {
    const m = matchMedia("(min-width: 1024px) and (hover: hover)")
    const sync = () => setCapable(m.matches)
    sync()
    m.addEventListener("change", sync)
    return () => m.removeEventListener("change", sync)
  }, [])

  useEffect(() => {
    const el = root.current
    if (!el || !capable) return
    const over = (e: Event) => {
      const href = hrefOf((e.target as HTMLElement).closest?.("tr[data-testid=table-row]"))
      if (href && state.current?.href !== href) setCurrent({ href, by: "pointer" })
    }
    const leave = () => state.current?.by === "pointer" && setCurrent(null)
    const focus = (e: Event) => {
      const href = hrefOf((e.target as HTMLElement).closest?.("tr[data-testid=table-row]"))
      if (href) setCurrent({ href, by: "keys" })
    }
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      const step = e.key === "j" || e.key === "ArrowDown" ? 1 : e.key === "k" || e.key === "ArrowUp" ? -1 : 0
      const rows = rowsOf(el)
      const at = rows.findIndex((r) => hrefOf(r) === state.current?.href)
      if (step) {
        if (!rows.length) return
        e.preventDefault()
        const next = rows[at === -1 ? (step > 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, at + step))]
        const href = hrefOf(next)
        if (!href) return
        setCurrent({ href, by: "keys" })
        next.scrollIntoView({ block: "nearest", behavior: e.repeat ? "auto" : "smooth" })
      } else if (e.key === "Enter" && at !== -1 && state.current?.by === "keys" && !(e.target as HTMLElement).closest?.("a,button")) {
        e.preventDefault()
        location.hash = state.current.href
      } else if (e.key === "Escape" && state.current) setCurrent(null)
    }
    el.addEventListener("pointerover", over)
    el.addEventListener("pointerleave", leave)
    el.addEventListener("focusin", focus)
    addEventListener("keydown", key)
    return () => {
      el.removeEventListener("pointerover", over)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("focusin", focus)
      removeEventListener("keydown", key)
    }
  }, [root, capable])

  // the current row is marked from here, by its link, so the table never re-renders for it
  useEffect(() => {
    if (mark.current) mark.current.textContent = current && capable ? `[data-peek-root] tr:has(a[href="${current.href.replace(/["\\]/g, "\\$&")}"]){background:rgba(255,255,255,0.08)}` : ""
  }, [current, capable])

  const open = capable && !!company
  const c = company ?? last
  const ratings = c && subs ? subs.get(c.slug) : null
  return (
    <>
      <style ref={mark} />
      <aside
        aria-live="polite"
        aria-label="Current company"
        data-testid="company-peek"
        data-open={open}
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-5 z-30 mx-auto hidden w-[min(940px,calc(100vw-2rem))] items-center gap-7 rounded-2xl border border-[var(--line)] bg-[#0e0f12] px-5 py-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.6)] lg:flex",
          "transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
          open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
        )}
      >
        {c && (
          <>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-white" data-testid="peek-name">
                {c.name}
              </p>
              <p className="mt-0.5 flex items-center gap-2 truncate text-[13px] text-muted-foreground">
                {c.quadrant && <QuadMark quadrant={c.quadrant} />}
                <span className="truncate">{[c.quadrant, c.firm.name, c.industry ?? c.vertical?.name].filter(Boolean).join(" · ")}</span>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[12px] text-muted-foreground">AI score</p>
              <p className={cn("mt-0.5 leading-none font-medium tabular-nums", c.score === null ? "text-[13px] text-muted-foreground" : "font-heading text-[26px] tracking-[-0.03em] text-white")} data-testid="peek-score">
                {scoreText(c.score)}
              </p>
            </div>
            <div className="flex shrink-0 gap-5">
              <Meter label="Durability" value={c.d} median={medD} />
              <Meter label="Opportunity" value={c.o} median={medO} />
            </div>
            <div className="shrink-0" role="img" aria-label={ratings ? `Ciridae's nine ratings out of 10: ${SUB_CODES.map((k) => `${k} ${ratings[k]}`).join(", ")}` : "Ratings not available"} data-testid="peek-ratings">
              <div className="flex h-7 items-end gap-[3px]">
                {SUB_CODES.map((k, i) => (
                  <span key={k} className={cn("relative h-full w-[7px] overflow-hidden rounded-[2px] bg-white/10", i === 5 && "ml-2")}>
                    <span className="absolute inset-0 origin-bottom bg-white/85 transition-transform duration-200 ease-out motion-reduce:transition-none" style={{ transform: `scaleY(${(ratings?.[k] ?? 0) / 10})` }} />
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] leading-none text-muted-foreground">Nine ratings, D then O</p>
            </div>
            <p className="flex shrink-0 items-center gap-1.5 text-[12px] text-muted-foreground max-xl:hidden">
              <kbd className="grid h-5 min-w-5 place-items-center rounded border border-[var(--line)] px-1 font-sans text-[11px]">J</kbd>
              <kbd className="grid h-5 min-w-5 place-items-center rounded border border-[var(--line)] px-1 font-sans text-[11px]">K</kbd>
              <kbd className="grid h-5 min-w-5 place-items-center rounded border border-[var(--line)] px-1 font-sans">
                <CornerDownLeftIcon className="size-3" />
              </kbd>
            </p>
          </>
        )}
      </aside>
    </>
  )
}

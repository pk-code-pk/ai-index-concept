import { useState } from "react"
import { MenuIcon } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { href } from "@/lib/route"
import { cn } from "@/lib/utils"

/** The seven sections of the index site, in the order the source site lists them. */
export const SECTIONS = [
  { id: "index", label: "Index", href: href.index() },
  { id: "companies", label: "Companies", href: href.companies() },
  { id: "firms", label: "Firms", href: href.firms() },
  { id: "chart", label: "Chart", href: href.chart() },
  { id: "public-comps", label: "Public Comps", href: href.publicComps() },
  { id: "methodology", label: "Methodology", href: href.methodology() },
  { id: "essay", label: "On Transformation", href: href.essay() },
] as const
export type SectionId = (typeof SECTIONS)[number]["id"]

export const TALK_HREF = "mailto:info@ciridae.com?subject=AI%20Transformation%20Index"

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring"

/**
 * Inline links to the seven sections. `current` marks one with aria-current and white text.
 * Plain anchors, so it needs no provider and is safe to use on the landing page.
 */
export function PrimaryNav({ current, className, underline = false, overlay = false }: { current?: SectionId; className?: string; underline?: boolean; /** Sits on top of imagery (the landing hero): lighter text with a soft shadow so it stays readable. */ overlay?: boolean }) {
  return (
    <nav aria-label="Index sections" className={cn("items-center", className)}>
      <ul className="flex items-center">
        {SECTIONS.map((s) => {
          const on = s.id === current
          return (
            <li key={s.id}>
              <a
                href={s.href}
                aria-current={on ? "page" : undefined}
                data-testid={`nav-${s.id}`}
                className={cn(
                  "relative block rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors duration-150",
                  FOCUS,
                  on ? "text-white" : overlay ? "text-white/85 hover:text-white" : "text-muted-foreground hover:text-white",
                  overlay && "[text-shadow:0_0_14px_rgba(0,0,0,0.9),0_1px_2px_rgba(0,0,0,0.8)]",
                  // the current section sits on the header's bottom hairline
                  underline && on && "after:absolute after:inset-x-2.5 after:-bottom-[12.5px] after:h-px after:bg-white",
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

/** The same seven links behind a menu button, for narrow screens. Closes itself when a link is followed. */
export function NavMenu({ current, className, footer }: { current?: SectionId; className?: string; footer?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open the menu"
        data-testid="nav-menu"
        className={cn("grid size-9 place-items-center rounded-full border border-[var(--line)] text-muted-foreground transition-colors hover:text-white", FOCUS, className)}
      >
        <MenuIcon className="size-4" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(86vw,340px)] gap-0 border-[var(--hairline)] bg-[#0a0b0d] p-0">
        <SheetHeader className="border-b border-[var(--hairline)] px-5 py-4">
          <SheetTitle className="text-base font-medium">AI Transformation Index</SheetTitle>
          <SheetDescription className="sr-only">Sections of the index</SheetDescription>
        </SheetHeader>
        <nav aria-label="Index sections" className="flex-1 overflow-y-auto p-2">
          <ul>
            {SECTIONS.map((s) => {
              const on = s.id === current
              return (
                <li key={s.id}>
                  <a
                    href={s.href}
                    aria-current={on ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    data-testid={`menu-${s.id}`}
                    className={cn("press flex items-center justify-between rounded-lg px-3 py-3 text-[15px] hover:bg-white/[0.05]", FOCUS, on ? "font-medium text-white" : "text-[#c9cfda]")}
                  >
                    {s.label}
                    {on && <span aria-hidden="true" className="size-1.5 rounded-full bg-white" />}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
        {footer !== false && (
          <div className="border-t border-[var(--hairline)] p-4">
            <a href={TALK_HREF} className={cn("press flex h-11 items-center justify-center rounded-full bg-white text-[15px] font-medium text-black hover:bg-white/85", FOCUS)}>
              Talk to Ciridae
            </a>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

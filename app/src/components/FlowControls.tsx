import { useEffect, type ReactNode } from "react"
import { ChevronLeftIcon, XIcon } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

// Focus-mode chrome for the guided flows (assessment, companies like yours), in the manner of Typeform and
// Linear's onboarding: leaving is a quiet close control in the header, and stepping between questions is a
// single icon button beside the main action, instead of a text "Back" link above the content.

function Key({ children }: { children: ReactNode }) {
  return <kbd className="ml-2 inline-grid h-5 min-w-5 place-items-center rounded border border-current/25 px-1 font-sans text-[11px] opacity-60">{children}</kbd>
}

const ICON_BTN =
  "grid size-9 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-ring"

/** Close control for a flow. Escape does the same, unless a dialog or menu has focus. */
export function ExitButton({ onExit, label = "Exit" }: { onExit: () => void; label?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return
      if (document.querySelector("[role=dialog], [role=listbox], [role=menu]")) return
      onExit()
    }
    addEventListener("keydown", onKey)
    return () => removeEventListener("keydown", onKey)
  }, [onExit])
  return (
    <Tooltip>
      <TooltipTrigger aria-label={label} data-testid="flow-exit" onClick={onExit} className={cn(ICON_BTN, "-mr-2")}>
        <XIcon className="size-[18px]" />
      </TooltipTrigger>
      <TooltipContent side="bottom" className="flex items-center text-[13px]">
        {label}
        <Key>Esc</Key>
      </TooltipContent>
    </Tooltip>
  )
}

/** Step back one question: an icon button that sits just before the main action, so forward and back share a row. */
export function PrevButton({ onPrev, disabled }: { onPrev: () => void; disabled?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger
        aria-label="Previous question"
        data-testid="assess-back"
        disabled={disabled}
        render={<button type="button" disabled={disabled} />}
        onClick={onPrev}
        className="grid size-11 shrink-0 place-items-center rounded-full border border-white/[0.12] text-muted-foreground outline-none transition-colors hover:border-white/25 hover:bg-white/[0.04] hover:text-white focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
      >
        <ChevronLeftIcon className="size-[18px]" />
      </TooltipTrigger>
      <TooltipContent className="flex items-center text-[13px]">
        Previous question
        <Key>⌫</Key>
      </TooltipContent>
    </Tooltip>
  )
}

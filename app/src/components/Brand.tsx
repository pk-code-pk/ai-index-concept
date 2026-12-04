import LOGO from "@/data/logo.json"
import { cn } from "@/lib/utils"

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1000 770" aria-hidden="true" className={cn("h-auto w-6", className)}>
      <g fill="currentColor">
        {Object.values(LOGO as Record<string, string>).map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  )
}

export function Brand({ onClick, className }: { onClick?: () => void; className?: string }) {
  return (
    <a
      href="#/"
      onClick={(e) => {
        if (!onClick) return
        e.preventDefault()
        onClick()
      }}
      className={cn("flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight text-white outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}
      aria-label="Ciridae, back to start"
    >
      <Mark />
      Ciridae
    </a>
  )
}

export function ConceptFooter({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs leading-relaxed text-muted-foreground", className)}>
      Concept page, not an official Ciridae property. Data from{" "}
      <a className="underline underline-offset-4 hover:text-white" href="https://ai-transformation.fyi" target="_blank" rel="noopener noreferrer">
        ai-transformation.fyi
      </a>
      .
    </p>
  )
}

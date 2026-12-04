import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SortState } from "@/lib/site-query"
import { cn } from "@/lib/utils"

export type SortChoice = { key: string; dir: "asc" | "desc"; label: string }

/**
 * Sort control for phone widths, where most column headers are hidden and cannot be clicked.
 * It writes the same sort state as the headers do, so the two never disagree.
 */
export function SortSelect({ sort, choices, onChange, className }: { sort: SortState; choices: SortChoice[]; onChange: (next: SortState) => void; className?: string }) {
  const id = (s: { key: string; dir: string }) => `${s.dir === "desc" ? "-" : ""}${s.key}`
  const current = choices.find((c) => id(c) === id(sort))
  return (
    <Select
      value={current ? id(current) : null}
      onValueChange={(v) => {
        const next = choices.find((c) => id(c) === v)
        if (next) onChange({ key: next.key, dir: next.dir })
      }}
    >
      <SelectTrigger aria-label="Sort by" data-testid="sort-select" className={cn("h-9! max-w-[62%] min-w-0 gap-1.5 rounded-full border-[var(--line)] bg-white/[0.03] pr-2.5 pl-3.5 text-[13px] text-white", className)}>
        <SelectValue className="truncate">{() => <span className="truncate">{current?.label ?? "Sort"}</span>}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="end" className="w-auto max-w-[92vw] min-w-(--anchor-width) p-1">
        {choices.map((c) => (
          <SelectItem key={id(c)} value={id(c)}>
            {c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

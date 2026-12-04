import type { ReactNode } from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export type FilterOption = { value: string; label: string; count?: number }
export type FilterSelect = {
  /** Stable key, usually the query key ("firm", "vertical", "industry"). */
  key: string
  /** Text for "no filter", also the accessible name: "All firms". */
  all: string
  value: string | undefined
  options: FilterOption[]
  onChange: (value: string | undefined) => void
}

type Props = {
  search?: { value: string; onChange: (value: string) => void; placeholder: string; label: string }
  /** At most three. A fourth is ignored. */
  selects?: FilterSelect[]
  /** Shown as a "Clear" button when given. Pass it only while a filter is set. */
  onClear?: () => void
  /** One trailing control, for example a CSV download button. */
  action?: ReactNode
  className?: string
}

const ALL = "__all"

/**
 * One row of filters above a table or chart: a search input, up to three selects and a clear control.
 * It holds no state. Read values from the route query and write them back with useQueryState.
 * On phones the search takes the full width and the selects wrap under it.
 */
export function FilterBar({ search, selects = [], onClear, action, className }: Props) {
  const shown = selects.slice(0, 3)
  if (import.meta.env.DEV && selects.length > 3) console.warn("FilterBar shows at most 3 selects")
  return (
    <div role="search" className={cn("flex flex-col gap-2.5 lg:flex-row lg:items-center", className)} data-testid="filter-bar">
      {search && (
        <InputGroup className="h-10 min-w-0 rounded-full border-[var(--line)] bg-white/[0.03] lg:max-w-[340px] lg:flex-1">
          <InputGroupAddon>
            <SearchIcon className="size-4 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder}
            aria-label={search.label}
            autoComplete="off"
            spellCheck={false}
            data-testid="filter-search"
            className="text-[15px] md:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
        </InputGroup>
      )}
      {(shown.length > 0 || onClear || action) && (
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 lg:flex-1 lg:flex-nowrap">
          {shown.map((s) => {
            const current = s.options.find((o) => o.value === s.value)
            return (
              <Select key={s.key} value={s.value ?? ALL} onValueChange={(v) => s.onChange(v === ALL || v === null ? undefined : String(v))}>
                <SelectTrigger aria-label={s.all} data-testid={`filter-${s.key}`} className={cn("h-10! min-w-0 flex-1 basis-[calc(50%-0.3125rem)] rounded-full border-[var(--line)] bg-white/[0.03] pr-3 pl-4 text-sm sm:basis-0 lg:max-w-[220px]", current ? "text-white" : "text-muted-foreground")}>
                  <SelectValue className="truncate">{() => <span className="truncate">{current?.label ?? s.all}</span>}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} align="start" className="max-h-[min(420px,var(--available-height))] w-auto max-w-[min(92vw,360px)] min-w-(--anchor-width) p-1">
                  <SelectItem value={ALL}>{s.all}</SelectItem>
                  <SelectSeparator />
                  {s.options.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      <span className="truncate">{o.label}</span>
                      {o.count !== undefined && <span className="ml-auto pl-3 text-xs text-muted-foreground tabular-nums">{o.count.toLocaleString("en-US")}</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          })}
          {onClear && (
            <Button variant="ghost" onClick={onClear} data-testid="filter-clear" className="h-10 gap-1.5 rounded-full px-3 text-sm font-normal text-muted-foreground hover:text-white">
              <XIcon className="size-3.5" />
              Clear
            </Button>
          )}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      )}
    </div>
  )
}

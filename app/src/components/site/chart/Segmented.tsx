import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

export type SegmentedOption<T extends string> = { value: T; label: string }

/**
 * A small either-or switch (metric, view, colour). One value is always on. It holds no state: read the value from
 * the route query and write it back in onChange.
 */
export function Segmented<T extends string>({ value, options, onChange, label, testId, className }: { value: T; options: readonly SegmentedOption<T>[]; onChange: (value: T) => void; /** Accessible name, for example "Rank sectors by". */ label: string; testId?: string; className?: string }) {
  return (
    <ToggleGroup
      value={[value]}
      onValueChange={(next) => {
        const picked = next.find((v) => v !== value) as T | undefined
        if (picked) onChange(picked)
      }}
      aria-label={label}
      spacing={0}
      data-testid={testId}
      className={cn("h-9 max-w-full gap-0.5 overflow-x-auto rounded-full border border-[var(--line)] p-[3px] [scrollbar-width:none]", className)}
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          data-testid={testId ? `${testId}-${o.value}` : undefined}
          className="h-full min-w-0 rounded-full! border-0! px-3 text-[13px] font-normal whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-transparent hover:text-white focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-white/[0.12] aria-pressed:text-white"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

import { useId, type ReactNode } from "react"
import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type Props = {
  label: ReactNode
  value: number
  onChange: (v: number) => void
  prefix?: string
  suffix?: string
  step?: number
  max?: number
  digits?: number // decimal places kept
  testId?: string
  className?: string
  compact?: boolean
  note?: ReactNode // where the value came from
  blankZero?: boolean // show an empty field, not 0, before anything is entered
  placeholder?: string
}

// A numeric input on Base UI's number field: digits only (no minus sign when the floor is zero),
// thousands grouped, and the text always settles on the value the model uses. Half-typed values
// ("", "12.") are tolerated while typing; anything past the limit snaps to the limit at once.
export function NumberField({ label, value, onChange, prefix, suffix, step = 1, max, digits = 0, testId, className, compact, note, blankZero, placeholder }: Props) {
  const id = useId()
  const top = max ?? Number.MAX_SAFE_INTEGER
  const p = 10 ** digits
  return (
    <NumberFieldPrimitive.Root
      id={id}
      value={blankZero && value === 0 ? null : value}
      onValueChange={(v) => onChange(v === null || !Number.isFinite(v) ? 0 : Math.round(Math.min(Math.max(v, 0), top) * p) / p)}
      min={0}
      max={max}
      step={step}
      locale="en-US"
      format={{ maximumFractionDigits: digits }}
      className={cn("min-w-0", className)}
    >
      <Label htmlFor={id} className={compact ? "sr-only" : "mb-2 block text-[13px] font-normal text-muted-foreground"}>
        {label}
      </Label>
      <InputGroup className="h-10 bg-white/[0.03]">
        {prefix && (
          <InputGroupAddon>
            <InputGroupText>{prefix}</InputGroupText>
          </InputGroupAddon>
        )}
        <NumberFieldPrimitive.Input render={<InputGroupInput />} data-testid={testId} placeholder={placeholder} className="text-[15px] text-white tabular-nums placeholder:text-white/25 md:text-[15px]" />
        {suffix && (
          <InputGroupAddon align="inline-end">
            <InputGroupText>{suffix}</InputGroupText>
          </InputGroupAddon>
        )}
      </InputGroup>
      {note && <p className="mt-2 text-[12px] leading-snug text-muted-foreground">{note}</p>}
    </NumberFieldPrimitive.Root>
  )
}

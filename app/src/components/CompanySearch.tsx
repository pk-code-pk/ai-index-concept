import { useDeferredValue, useEffect, useMemo, useState, type CSSProperties } from "react"
import { ArrowRightIcon } from "lucide-react"
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { Skeleton } from "@/components/ui/skeleton"
import { searchIndex, type Company } from "@/lib/index-data"
import { searchPublic, type PublicCompany } from "@/lib/public-data"
import { useIndex } from "@/lib/use-index"

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialQuery?: string
  onPick: (company: Company) => void
  onPickPublic: (company: PublicCompany) => void
  onLike: () => void
  onAssess: () => void
}

function Row({ company }: { company: Company }) {
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-white">{company.name}</p>
        <p className="truncate text-[13px] text-muted-foreground">{company.firm}</p>
      </div>
      <div className="shrink-0 text-right">
        {company.score === null ? (
          <p className="text-[13px] text-muted-foreground">Not scored yet</p>
        ) : (
          <p className="text-[15px] font-medium text-white tabular-nums">
            {company.score.toFixed(1)}
            <span className="ml-1 text-[13px] font-normal text-muted-foreground">/ 100</span>
          </p>
        )}
      </div>
    </>
  )
}

export function CompanySearch({ open, onOpenChange, initialQuery = "", onPick, onPickPublic, onLike, onAssess }: Props) {
  const ix = useIndex(open)
  const [query, setQuery] = useState(initialQuery)
  const deferred = useDeferredValue(query)
  useEffect(() => {
    if (open) setQuery(initialQuery)
  }, [open, initialQuery])

  const matches = useMemo(() => (ix ? searchIndex(ix, deferred) : []), [ix, deferred])
  // keep the highlight on the best match as the list changes, so Enter always opens the top result
  const [selected, setSelected] = useState("__like")
  const exact = matches.filter((m) => m.exact)
  const close = matches.filter((m) => !m.exact)
  const publics = useMemo(() => (ix ? searchPublic(ix.pub, deferred) : []), [ix, deferred])
  // a ticker, or a name the index does not have, puts the public group on top
  const publicFirst = publics.length > 0 && (exact.length === 0 || publics[0].ticker.toLowerCase() === deferred.trim().toLowerCase())
  const typed = deferred.trim().length >= 2 || publics.length > 0
  const top = publicFirst ? `public-${publics[0].ticker.toLowerCase()}` : (matches[0]?.company.slug ?? (publics[0] ? `public-${publics[0].ticker.toLowerCase()}` : "__like"))
  useEffect(() => setSelected(top), [top])
  // The list may use the height that is really visible: on a phone that is the visual viewport, which
  // shrinks when the keyboard is up, so the two fallback rows at the end are reachable, not cut off.
  const [seen, setSeen] = useState<number | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!open || !vv) return
    const sync = () => setSeen(Math.round(vv.height))
    sync()
    vv.addEventListener("resize", sync)
    return () => vv.removeEventListener("resize", sync)
  }, [open])
  const itemClass = "press cursor-pointer gap-4 px-3 py-2.5 [&>svg:last-child]:hidden"

  const publicGroup = publics.length > 0 && (
            <CommandGroup heading="Public, estimated from 10-K (not Ciridae's published scores)">
              {publics.map((c) => (
                <CommandItem key={c.ticker} value={`public-${c.ticker.toLowerCase()}`} onSelect={() => onPickPublic(c)} className={itemClass} data-testid="search-public">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium text-white">{c.display}</p>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {c.ticker}, {c.vertical}
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-[15px] font-medium text-white tabular-nums">
                    {c.score.toFixed(1)}
                    <span className="ml-1 text-[13px] font-normal text-muted-foreground">est.</span>
                  </p>
                </CommandItem>
              ))}
            </CommandGroup>
  )

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Find your company"
      description="Search the companies in Ciridae's AI Transformation Index"
      className="top-[12%] gap-0 border border-white/10 bg-[#0c0d10]/95 shadow-[0_24px_80px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.06)] ring-0 backdrop-blur-xl sm:top-[18%] sm:max-w-[600px]"
    >
      <Command shouldFilter={false} loop value={selected} onValueChange={setSelected} className="bg-transparent p-0">
        <div className="border-b border-white/[0.08] p-1.5 [&_[data-slot=command-input-wrapper]]:p-0 [&_[data-slot=input-group]]:h-12! [&_[data-slot=input-group]]:border-0 [&_[data-slot=input-group]]:bg-transparent [&_[data-slot=input-group]]:ring-0!">
          <CommandInput value={query} onValueChange={setQuery} placeholder="Company name, for example Planet DDS" className="text-base md:text-base" data-testid="search-input" />
        </div>
        <CommandList className="max-h-[min(calc(var(--seen,100svh)-12svh-86px),620px)] scroll-py-1.5 p-1.5 sm:max-h-[min(calc(var(--seen,100svh)-18svh-130px),620px)]" style={seen ? ({ "--seen": `${seen}px` } as CSSProperties) : undefined} data-testid="search-list">
          {!ix && (
            <div className="space-y-3 p-3" aria-label="Loading the index">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-4">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                  <Skeleton className="h-4 w-14" />
                </div>
              ))}
            </div>
          )}
          {ix && !typed && (
            <p className="px-3 py-5 text-sm text-muted-foreground">
              {ix.n.toLocaleString("en-US")} scored companies, by name or by firm, plus {ix.pub.list.length} public companies by name or ticker.
            </p>
          )}
          {ix && typed && matches.length === 0 && publics.length === 0 && (
            <p className="px-3 py-5 text-sm text-muted-foreground" data-testid="search-empty">
              No company in the index matches <span className="text-white">"{deferred.trim()}"</span>. Public companies like yours are the fastest way in.
            </p>
          )}
          {publicFirst && publicGroup}
          {exact.length > 0 && (
            <CommandGroup heading="In the index">
              {exact.map(({ company }) => (
                <CommandItem key={company.slug} value={company.slug} onSelect={() => onPick(company)} className={itemClass} data-testid="search-result">
                  <Row company={company} />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {close.length > 0 && (
            <CommandGroup heading={exact.length ? "Similar names" : "No exact match. Did you mean"}>
              {close.map(({ company }) => (
                <CommandItem key={company.slug} value={company.slug} onSelect={() => onPick(company)} className={itemClass} data-testid="search-suggestion">
                  <Row company={company} />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {!publicFirst && publicGroup}
          {ix && (
            <>
              <CommandSeparator alwaysRender className="mx-1.5 my-1.5 bg-white/[0.08]" />
              <CommandGroup heading="Not listed, or want your own read?">
                <CommandItem value="__like" onSelect={onLike} className={itemClass} data-testid="search-like">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium text-white">Find companies like yours</p>
                    <p className="text-[13px] text-muted-foreground">Public comparables from three inputs</p>
                  </div>
                  <ArrowRightIcon className="size-4 text-muted-foreground" />
                </CommandItem>
                <CommandItem value="__assess" onSelect={onAssess} className={itemClass} data-testid="search-assess">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-medium text-white">Answer nine questions</p>
                    <p className="text-[13px] text-muted-foreground">A self-assessed score on the same framework</p>
                  </div>
                  <ArrowRightIcon className="size-4 text-muted-foreground" />
                </CommandItem>
              </CommandGroup>
            </>
          )}
        </CommandList>
        <div className="hidden items-center justify-between border-t border-white/[0.08] px-4 py-2.5 text-xs text-muted-foreground sm:flex">
          <span>Arrow keys to move, Enter to open, Esc to close</span>
          <span>Scores published by Ciridae on ai-transformation.fyi</span>
        </div>
      </Command>
    </CommandDialog>
  )
}

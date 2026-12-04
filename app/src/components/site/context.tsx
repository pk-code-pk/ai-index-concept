import { createContext, useCallback, useContext } from "react"
import type { NavigateOptions, Query, Route, SiteRoute } from "@/lib/route"
import { withQuery, type QueryPatch } from "@/lib/site-query"

export type SiteNav = {
  /** Go to a route. Pass { replace: true } for state changes that should not add a Back step. */
  navigate: (next: Route, opts?: NavigateOptions) => void
  /** Opens the company lookup dialog that lives in App. */
  openSearch: (initial?: string) => void
}

const SiteNavContext = createContext<SiteNav | null>(null)

/** Provided once in App, around every screen. */
export const SiteNavProvider = SiteNavContext.Provider

/** navigate() and openSearch() for any component under App. */
export function useSiteNav(): SiteNav {
  const nav = useContext(SiteNavContext)
  if (!nav) throw new Error("useSiteNav must be used under SiteNavProvider")
  return nav
}

/**
 * Page state in the URL. Returns the current query and a setter that patches it.
 * By default a change replaces the current history entry and keeps the scroll position, which is right for typing
 * in a filter. Pass { push: true } for steps the visitor would expect Back to undo (opening a drill-down, a tab).
 */
export function useQueryState<R extends SiteRoute>(route: R): [Query, (patch: QueryPatch, opts?: { push?: boolean; keepScroll?: boolean }) => void] {
  const { navigate } = useSiteNav()
  const set = useCallback(
    (patch: QueryPatch, opts?: { push?: boolean; keepScroll?: boolean }) => navigate(withQuery(route, patch), opts?.push ? { keepScroll: opts.keepScroll ?? true } : { replace: true }),
    [navigate, route],
  )
  return [route.query, set]
}

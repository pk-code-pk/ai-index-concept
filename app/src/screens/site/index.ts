import type { SiteScreen } from "@/lib/route"

// One lazy chunk per screen, so the landing bundle carries none of them.
export const SITE_SCREENS = {
  index: () => import("@/screens/site/IndexHub"),
  companies: () => import("@/screens/site/Companies"),
  firms: () => import("@/screens/site/Firms"),
  firm: () => import("@/screens/site/FirmDetail"),
  sector: () => import("@/screens/site/SectorDetail"),
  chart: () => import("@/screens/site/Chart"),
  "public-comps": () => import("@/screens/site/PublicComps"),
  methodology: () => import("@/screens/site/Methodology"),
  essay: () => import("@/screens/site/Essay"),
} satisfies Record<SiteScreen, () => Promise<unknown>>

/** Fetches every site screen's code ahead of the click, once the browser is idle. */
export function preloadSiteScreens() {
  for (const load of Object.values(SITE_SCREENS)) void load()
}

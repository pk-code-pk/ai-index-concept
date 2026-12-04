import { useEffect, useState } from "react"
import { buildPublic, type PublicData } from "@/lib/public-data"

// The 12 public companies this app scored from 10-K filings (src/data/public.json). They are our AI estimates,
// never Ciridae's scores, and they load on their own so the index pages do not pull in the lookup index.
let cache: Promise<PublicData> | null = null
let ready: PublicData | null = null

export function loadPublic(): Promise<PublicData> {
  cache ??= import("@/data/public.json").then((m) => {
    ready = buildPublic(m.default as unknown as Parameters<typeof buildPublic>[0])
    return ready
  })
  return cache
}

/** null until the file has loaded, then the same object on every render. */
export function usePublic(): PublicData | null {
  const [data, setData] = useState<PublicData | null>(ready)
  useEffect(() => {
    let live = true
    void loadPublic().then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [])
  return data
}

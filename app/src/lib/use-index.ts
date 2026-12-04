import { useEffect, useState } from "react"
import { loadIndex, type IndexData } from "@/lib/index-data"

// Loads the full company index (a large chunk) once `enabled` is true; stays loaded after that.
export function useIndex(enabled = true) {
  const [ix, setIx] = useState<IndexData | null>(null)
  useEffect(() => {
    if (!enabled || ix) return
    let live = true
    loadIndex().then((d) => live && setIx(d))
    return () => {
      live = false
    }
  }, [enabled, ix])
  return ix
}

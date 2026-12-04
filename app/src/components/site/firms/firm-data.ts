import type { SiteFirm } from "@/lib/site-data"

// Small readers for firm rows, shared by the firm table and the firm page.

/** "345 Park Avenue, New York, NY 10154, United States" reads as "New York, NY, United States". Most rows are already a city. */
export function shortPlace(hq: string | null): string | null {
  if (!hq) return null
  let parts = hq.split(",").map((p) => p.trim()).filter(Boolean)
  while (parts.length > 2 && /^\d/.test(parts[0])) parts = parts.slice(1)
  return parts.map((p) => p.replace(/\s+\d{4,}(-\d+)?$/, "")).join(", ")
}

/** Scale ends that hold every firm's lowest and highest company score, rounded out to fives. */
export function scoreDomain(firms: SiteFirm[]): [number, number] {
  let lo = 100
  let hi = 0
  for (const f of firms) {
    if (f.min !== null) lo = Math.min(lo, f.min)
    if (f.max !== null) hi = Math.max(hi, f.max)
  }
  return lo > hi ? [0, 100] : [Math.floor(lo / 5) * 5, Math.ceil(hi / 5) * 5]
}

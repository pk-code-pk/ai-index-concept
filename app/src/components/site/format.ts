// Number formats shared by the index pages. No en or em dashes: a missing value reads "Not scored" or "n/a".

/** 83.1 */
export const f1 = (x: number) => x.toFixed(1)
/** 5,976 */
export const int = (x: number) => Math.round(x).toLocaleString("en-US")
/** +11.1% and -2.3%, for returns. */
export const signedPct = (x: number, digits = 1) => `${x > 0 ? "+" : x < 0 ? "-" : ""}${Math.abs(x).toFixed(digits)}%`
/** +12.2 and -4.0, for gaps against a reference. */
export const signed = (x: number, digits = 1) => `${x > 0 ? "+" : x < 0 ? "-" : ""}${Math.abs(x).toFixed(digits)}`
/** $246B, $1.5B, $850M from a figure in billions. */
export const usdB = (b: number) => (b >= 100 ? `$${Math.round(b)}B` : b >= 1 ? `$${Number(b.toFixed(1))}B` : `$${Math.round(b * 1000)}M`)
/** A score or the words for a missing one. */
export const scoreText = (x: number | null | undefined, missing = "Not scored") => (x == null ? missing : f1(x))
/** "1 company", "2 companies" */
export const plural = (n: number, one: string, many: string) => `${int(n)} ${n === 1 ? one : many}`

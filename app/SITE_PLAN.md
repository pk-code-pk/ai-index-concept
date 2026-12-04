# Index site plan

The brief for the three page builders. The foundation (data, routes, shell, shared components, stub pages) is
in place and committed. Every route below already renders, so navigation works end to end today. Your job is
to replace the body of your stub pages. Read this file fully before writing code.

## 1. What we are building

A local rebuild of the content of https://ai-transformation.fyi (Ciridae's AI Transformation Index: 5,976
PE-backed companies, 161 firms, 27 verticals), organized the way Anthropic's Economic Index site is organized:
a hub with section tabs, drill-downs whose state lives in the URL, rankings with reference marks, a filterable
data explorer with download, and a long-form report page with chapter nav, numbered figures and footnotes.

We borrow that ORGANIZATION only. The look stays this app's own: dark, Linear and Vercel grade, Geist and
Inter Tight, the tokens in `src/index.css`. Do not copy Anthropic's look, text or assets.

Research briefs (read both):
- `/private/tmp/claude-501/-Users-praneelkhiantani/d9fd73f8-2340-40e4-84ac-09e0ee1038fc/scratchpad/research/anthropic-economic-index.md`
- `/private/tmp/claude-501/-Users-praneelkhiantani/d9fd73f8-2340-40e4-84ac-09e0ee1038fc/scratchpad/research/ai-transformation-inventory.md`

## 2. Rules (the owner's, not negotiable)

1. No em or en dashes anywhere: UI copy, code comments, commit messages. No monospace fonts.
2. The running app makes zero requests to any non-localhost host. All data comes from `src/data/site/*.json`,
   written by `scripts/fetch-site-data.py`. No remote images, logos, fonts or scripts. Outbound links are fine.
3. Content policy. Numbers, names and structured data from ai-transformation.fyi are fine. Ciridae's prose is
   not: no per-company rationales, executive summaries, essay text or methodology text. Where prose matters,
   write a short explanation in our own words and link to the source page with `SourceNote`. Do not download
   per-company or per-firm payloads.
4. Labels. Index scores are Ciridae's and are labelled as Ciridae's. The 12 public-company scores in
   `src/data/public.json` are our AI estimates from 10-K filings and are never presented as Ciridae's.
   The footer line "Concept page, not an official Ciridae property" stays (SiteShell renders it).
5. UI taste. One action per row. At most 4 stats in a row. No eyebrow labels above headings. No pill chips
   everywhere. No three identical stat cards. No neon glow. Use real library components (shadcn in
   `src/components/ui`, Magic UI, Motion Primitives, Origin UI patterns, Evil Charts in
   `src/components/evilcharts`), not hand-rolled basics. Add shadcn parts with
   `yes n | npx shadcn add <name>` (never let it overwrite an existing file).
6. Do not modify `src/components/result/SectionNav.tsx` or the landing hero's look.
7. Machine load. At most ONE headless browser at a time, closed with `browser.close()` as soon as you have
   what you need. Never run `pkill chrome-headless-shell`. Never open a visible browser. Avoid the landing page
   in tests (its WebGL is slow headless; if you must, wait 8 seconds). The dev server already runs at
   http://localhost:5177/ : do NOT restart it. Never push.
8. Every UI thing you add: screenshot it at 1440 and 390 wide and LOOK at the image before calling it done.
   Check `document.documentElement.scrollWidth` equals the viewport width at 390.
9. Type-check with `npx tsc --noEmit -p tsconfig.app.json`. Commits are small and end with
   `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`.
10. Other agents commit to this repo while you work. Stage only your own files by path. Never `git add -A`,
    never stash, never reset.

Playwright: `require('playwright-core')`,
`chromium.launch({ headless: true, executablePath })` where executablePath is
`ls -d ~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-*/chrome-headless-shell | tail -1`.
Working examples: `.../scratchpad/found/shoot.cjs` and `interact.cjs`.

## 3. Information architecture

Seven sections, same split and order as the source site. The header nav lists them on every page.

| Section | Route | File | Economic Index pattern it follows |
|---|---|---|---|
| Index (hub) | `#/index` | `screens/site/IndexHub.tsx` | Hub with section tabs, headline blocks, ranking view, data explorer |
| Sector detail | `#/sectors/{slug}` | `screens/site/SectorDetail.tsx` | State or country detail page: rank header, overview stats, drill-down |
| Companies | `#/companies` | `screens/site/Companies.tsx` | Job explorer: search, filters, sort, paged list |
| Company detail | `#/result?c={slug}` | `screens/Result.tsx` (existing) | Detail page |
| Firms | `#/firms` | `screens/site/Firms.tsx` | Ranking view, top and all |
| Firm detail | `#/firms/{slug}` | `screens/site/FirmDetail.tsx` | Detail page with rank against peers |
| Chart | `#/chart` | `screens/site/Chart.tsx` | The map: one interactive figure, hover card, click to detail |
| Public Comps | `#/public-comps` | `screens/site/PublicComps.tsx` | Grouped explorer |
| Methodology | `#/methodology` | `screens/site/Methodology.tsx` | Appendix: definitions and caveats |
| On Transformation | `#/on-transformation` | `screens/site/Essay.tsx` | Report page: chapter nav, numbered figures, footnotes |

Patterns to carry over everywhere:
- State lives in the URL. Filters, sort, page, the open tab and the selected drill-down are query keys, so every
  view is a shareable link and Back restores it. Use `useQueryState(route)`.
- Rankings show a reference mark (index median or mean) and say what it is. Use `RankBar` and `RankLegend`.
- Rank language in plain words: "ranks 4th of 27 sectors". `rankOf()` is in `lib/site-data`.
- Caveats sit at the point of use: a note under the chart, a numbered footnote, an explicit "Not scored" state.
  Never hide a data limit on a separate page.
- Explicit empty and loading states (DataTable has both built in).
- "Data as of" stamp on every page header (`PageHeader asOf={stats.asOf}`).

### What each page must contain

**Index hub (Builder A).** Section tabs in the URL (`s`): overview, sectors, distribution, explorer.
1. Headline stats: `StatRow`, at most 4 (companies, firms, sectors, median AI score), then one sentence in our
   words on what the two scores mean, with a link to Methodology.
2. Quadrant figure: every scored company by durability (x) and opportunity (y), split at the medians (66 and
   52.5). Draw it from `stats.cells` (690 positions with counts), not 5,947 separate dots. Show the four counts
   (`stats.quad`, order in `QUADRANTS`). Link to `#/chart` for the full interactive version.
3. Distribution: histogram of AI scores (`stats.hist.score`), with the median marked, and a toggle for
   durability and opportunity (`stats.hist.d`, `stats.hist.o`).
4. Sector ranking: all 27 verticals as `RankBar` rows with a metric toggle (`metric`: score, d, o, gap) and a
   top and all switch (`view`). Reference mark is the index median of that metric. Each row links to
   `#/sectors/{slug}`.
5. Data explorer: `FilterBar` (search, firm, sector, industry) plus `DataTable` preview, a row count, and a
   "Download CSV" action built in the browser with `toCsv()` and `downloadText()` from `lib/site-query`
   (filtered rows, all pages). State in the query (`q`, `firm`, `vertical`, `industry`, `quad`, `sort`, `page`).
6. One link to the essay ("Read the report"), as the Economic Index hub does.

**Sector detail (Builder A).** Parent link back to `#/index?s=sectors`. Header says how the sector ranks
("3rd of 27 by median AI score"). Overview `StatRow`. Then: its quadrant split against the index split, its
industries (`vertical.industries`), its most active sponsors (`vertical.firms`, link to firm pages), public comp
summary (`vertical.comps`, link to `#/public-comps?vertical={slug}`), and a paged company table
(`companiesOfVertical`) with a "most durable, most opportunity, highest score" sort. Unknown slug: the stub
already shows a not-found state, keep it.

**Chart (Builder A).** The full interactive scatter. Colour by quadrant by default (`color`), filter by firm,
sector, industry or quadrant (`firm`, `vertical`, `industry`, `quad`), hover card with name, firm and scores,
click opens `#/result?c={slug}`. `c` highlights one company. Median lines labelled. A table view of the same
filtered set under it (accessibility), which can simply link to `#/companies` with the same filters.

**Companies (Builder B).** The stub already has a working table: extend it. Columns: company, firm (with
co-sponsor count), sector, industry, HQ, durability, opportunity, AI score, quadrant. Add the `quad` filter.
On phones show a second line under the name (firm and sector) instead of extra columns. The 29 unscored
companies read "Not scored". Rows open `#/result?c={slug}`.

**Firms (Builder B).** Table of 161 firms: name, HQ, AUM, portfolio count, average AI score with a `RankBar`
style reference to the index median, average durability and opportunity, margin of safety (`gap`). Search and
sort in the query. Rows open `#/firms/{slug}`.

**Firm detail (Builder B).** Parent link to Firms. Header: name, HQ, AUM, website link (outbound). Rank
against the other firms. `StatRow` (portfolio companies, average AI score, durability, opportunity). Quadrant
split of the portfolio (`firm.quad`) against the index. Sector mix (`firm.sectors`, link to sector pages).
Portfolio table (`companiesOfFirm`, includes co-sponsored companies, say so). If the firm appears in the essay
data (`essay.mosFirm`, `essay.alpha` by slug) show its comp return and link to the essay.

**Result page enrichment (Builder B).** For an index company (`route.slug`), load
`useSiteData("companies")` and show: sector (link to `#/sectors/{slug}`), industry, HQ, lead firm (link to
`#/firms/{slug}`), co-sponsors (links), public comp returns (`ret6m`, `retCowork`), and the existing link to
Ciridae's write-up. Sub-score ratings (D1..D5, O1..O4) are NOT in our data (see section 4): do not show or
invent them for index companies. The public-company results keep their own AI-estimated sub-scores, unchanged.
Do not touch `SectionNav.tsx`. Keep the header's "Index" link.

**Public Comps (Builder C).** `useSiteData("comps")`: 27 sectors, 505 industry groups, 2,442 listings, 1,004
tickers. Sector picker in the query (`vertical`), then industry groups, each a table: company, ticker, exchange,
market cap, P/E, EV/EBITDA, 6 month return, return since the Cowork launch. Sector header shows its portfolio
count, average durability and opportunity, average 6 month move. Stamp the market data date
(`comps.asOf`, September 10, 2026: it is older than the index data, say so). Where one of our 12 AI-estimated
public companies appears, it may link to `#/result?p={TICKER}`, labelled as our estimate.

**Methodology (Builder C).** Our own short explanation, with the facts from the inventory brief section 4:
AI score is the square root of durability times opportunity, both 0 to 100; five durability factors and four
opportunity factors, each rated 1 to 10; the four quadrants split at the medians; what "margin of safety"
means. A worked example with a real company from the data. Definitions list, caveats (scores are opinions,
29 unscored, snapshot dates), and a clear section on how OUR public estimates differ. Chapter anchors in `s`.
Link to Ciridae's page for the full rubric. Do not reproduce their anchor text or calibration write-ups.

**On Transformation (Builder C).** Report page. Sticky chapter nav (numbered, state in `s`), then for each
chapter a two or three sentence summary in our own words and its numbered figures (`Figure number="2.1"`)
rebuilt from `useSiteData("essay")`: quadrant map, margin of safety by sector, company scatter with regression
line, firm gap against comp returns, predictor comparison, firm quadrant splits, alpha against sector beta,
quintile timeline. Superscript footnotes linking to a numbered list at the bottom (snapshot size, dates, what
each series is). State once, near the top, that the essay was written on 5,425 companies while the live index
has 5,976. End with a link to the original essay. No copied sentences.

## 4. Data

Run `python3 scripts/fetch-site-data.py` to refresh (curl, at most 3 requests a second, raw copies in the
git-ignored `data-raw/site/`), or `--offline` to rebuild from the raw copies. It prints a check and exits
non-zero if a count is off. Last run: 5,976 companies, 5,947 scored, 161 firms, 27 verticals, 149 industries,
medians 66 and 52.5, mean score 54.95, quadrants Star 911, Fortress 2,255, Hail Mary 2,205, Cooked 576.
The script also rewrites `src/data/companies.json` and `landing.json` in their old shape (byte-identical today).

Files in `src/data/site/` (never import them directly, use the loaders):

| Loader name | File | Size (gzip) | Contents |
|---|---|---|---|
| `stats` | stats.json | 11 KB (3) | counts, medians, means, `quad`, `hist.score/d/o` (101 bins), `hist.tenths`, `cells` [d, o, count], `comps` summary |
| `companies` | companies.json | 672 KB (215) | 5,976 rows: slug, name, lead firm, co-sponsors, vertical, industry, hq, domain, d, o, score, ret6m, retCowork |
| `firms` | firms.json | 85 KB (15) | 161 firms: aum, hq, website, n, scored, dealTeam, avgScore, medScore, min, max, avgD, avgO, gap, quad, sectors |
| `verticals` | verticals.json | 30 KB (7) | 27 sectors: n, scored, medD, meanD, medO, meanO, medScore, meanScore, gap, quad, firms (top 10), industries, top (5 slugs), comps |
| `comps` | public-comps.json | 263 KB (63) | sector, then industry segment, then listings with market data |
| `essay` | essay.json | 131 KB (46) | thresholds, quadrants, mosCompany, mosFirm, predictors, mosByVertical, firmSplit, sleeves, alpha, timeline |

Load `stats` first on every page (tiny). Load `companies` only where rows are needed.

Things to know about the data:
- **Sub-scores are not available.** The nine ratings exist only inside per-company and per-firm payloads, next
  to the rationale text, which we do not download. If the owner later approves fetching the 161 firm files for
  the numbers alone, they would be added to `companies` as extra columns. Until then, design without them.
- 29 companies are unscored: `d`, `o`, `score`, `vertical`, `industry` and `quadrant` are null for them.
- Company slugs are percent-encoded where the name has non-ASCII letters (`%C3%A7elebi`). Always pass a slug
  through `href.company(slug)` and `SOURCE.company(slug)`; never build the link by hand.
- One firm slug is non-ASCII (`rhône-group`). `href.firm()` handles it.
- `score` is rounded to one decimal, as on the source site. `d` is a whole number, `o` moves in steps of 2.5.
- Firm `avgScore`, `avgD`, `avgO`, `min`, `max` are as published. `medScore`, `quad` and `sectors` are derived
  here over every company the firm is linked to (lead or co-sponsor). 6,567 firm links for 5,976 companies.
- `ret6m` and `retCowork` are the average return of a company's public comps, in percent. "Cowork" is the
  Claude Cowork launch on January 12, 2026, which the essay uses as a marker.
- Essay data is the essay's own older snapshot (5,425 companies, published March 18, 2026). Its counts differ
  from the live index on purpose. `essay.firmSplit` comes from a source series named `firmSoftwareSplit`: it
  looks like each firm's software holdings only (Thoma Bravo shows 55 there, 61 in the index). Check the
  original figure before you label it. `essay.sleeves[].dots[].kind` is software, services or other.
- The 27 verticals here are not the three verticals of our public estimates (`public.json`, used by
  `#/like?v=`). Do not mix the two key spaces.
- Dropped on purpose: all prose, deal partner names, ids, logo and image links, price history.

### Loader API (`src/lib/site-data.ts`)

```ts
loadSiteData(name): Promise<SiteDataMap[name]>      // cached, one chunk per dataset
useSiteData(name, enabled = true): SiteDataMap[name] | null   // null while loading

type SiteCompany = { slug, name, firm: FirmRef, co: FirmRef[], vertical: VerticalRef | null, industry, hq,
                     domain, d, o, score, ret6m, retCowork, quadrant: Quadrant | null }
type CompaniesData = { all, scored, bySlug: Map, byFirm: Map, byVertical: Map, firms: FirmRef[],
                       verticals: VerticalRef[], industries: string[], medD, medO }
type FirmsData = { all: SiteFirm[], bySlug }      type VerticalsData = { all: SiteVertical[], bySlug }
type PublicCompsData = { asOf, verticals: CompVertical[], bySlug }   // segments[].comps[]: PublicComp
type EssayData, SiteStats, SiteFirm, SiteVertical, PublicComp       // see the file, every field is typed

companyBySlug(companies, slug)   firmBySlug(firms, slug)   verticalBySlug(verticals, slug)
companiesOfFirm(companies, firmSlug)        // lead and co-sponsored, highest score first
companiesOfVertical(companies, verticalSlug)
quadrantOf(d, o, { medD, medO })            // same tie rule as the result page: ties go up
percentileOf(score, stats)                  // exact, the same function as the result page
rankOf(value, values)   medianOf(values)   quadCounts(companies)
QUADRANTS   // ["Star", "Fortress", "Hail Mary", "Cooked"], the order of every quad array
SOURCE      // links to the matching ai-transformation.fyi pages, SOURCE.company(slug)
longDate(iso)
```

### Routes (`src/lib/route.ts`)

```ts
type SiteRoute = { screen: "index" | "companies" | "firms" | "chart" | "public-comps" | "methodology" | "essay"; query }
               | { screen: "firm" | "sector"; slug; query }
RouteOf<"companies">        // the prop type of a page
href.index(q?) href.companies(q?) href.company(slug) href.publicCompany(ticker) href.firms(q?) href.firm(slug)
href.sector(slug) href.chart(q?) href.publicComps(q?) href.methodology(s?) href.essay(s?)
```

Plain `<a href={href.firm(slug)}>` links are first-class: the router counts them as in-app steps and starts the
new page at the top. Use them for navigation. Use `useQueryState` for state changes on the same page.

Query keys each page keeps (`SITE_KEYS`; anything else in a link is dropped, so adding a key is a shared change):

| Page | Keys |
|---|---|
| index | s, metric, view, sector, q, firm, vertical, industry, quad, sort, page |
| companies | q, firm, vertical, industry, quad, sort, page |
| firms | q, sort, page |
| firm | q, vertical, quad, sort, page |
| sector | view, q, firm, industry, quad, sort, page |
| chart | color, firm, vertical, industry, quad, c |
| public-comps | q, vertical, industry, sort |
| methodology, essay | s |

Value rules: `page` is 2 or more (1 is the default and never written); `sort` is `key` or `-key` (descending),
letters and digits only; `quad` is star, fortress, hail-mary or cooked; everything else is free text up to 80
characters, so validate it against your own list (an unknown `s` or `metric` should fall back to the default).

Helpers in `src/lib/site-query.ts`: `readSort(query, allowedKeys, fallback)`, `sortValue(sort, fallback)`,
`readPage(query)`, `pageCount(rows)`, `PAGE_SIZE` (50), `withQuery(route, patch)`, `hasAny(query, keys)`,
`matchesText(needle, ...haystack)`, `toCsv(columns, rows)`, `downloadText(filename, text)`.

## 5. Shared components (`src/components/site`, import from `@/components/site`)

Read `src/screens/site/Companies.tsx` first: it is the reference use of the table, filters and query state.

```tsx
<SiteShell current="firms" title="EQT" source={SOURCE.firms} width="wide" | "text">   // header, nav, footer, tab title
<PageHeader title lede? asOf={stats?.asOf ?? null} stamp? parent={{ label, href }}? action? />
<StatRow items={[{ label, value: number | string | null, digits?, prefix?, suffix?, note?, href?, testId? }]} />  // max 4
<RankBar label value max? reference={{ value, label }}? valueText? rank? note? href? highlight? testId? />
<RankLegend label="Index median" value={54.5} />
<FilterBar search={{ value, onChange, placeholder, label }}? selects={[{ key, all, value, options, onChange }]}? onClear? action? />  // max 3 selects
<DataTable rows={T[] | null} columns={Column<T>[]} rowKey caption noun={["company", "companies"]}
           sort onSortChange page onPageChange rowHref? empty? pageSize? />
   Column<T> = { key, header, cell, sort?, firstDir?, align?, hideBelow?: "sm" | "md" | "lg", primary?, className? }
sortRows(rows, accessor, dir)     // same ordering as the table, for CSV export
<Section id? title lede? action?>          // h2 block, scroll target for tabs and chapter navs
<Figure number="2.1"? title caption? note?> // numbered figure frame for every chart
<SourceNote href={SOURCE.companies} label?>our own sentence</SourceNote>
<PrimaryNav /> <NavMenu />                 // already used by SiteShell and the landing header
const { navigate, openSearch } = useSiteNav()
const [query, setQuery] = useQueryState(route)   // setQuery(patch, { push?: boolean }); default replaces, no new Back step
f1, int, signed, signedPct, usdB, scoreText, plural   // number formats, no dashes for missing values
```

Conventions the shared pieces already follow, keep to them in your own components:
- Colours: white on black, `text-muted-foreground` (#8d95a5) for secondary, `#c9cfda` for body on dark,
  `var(--hairline)` and `var(--line)` for borders, `--brand` blue only for the one thing a view is about.
  Text never wears a series colour. Status and quadrant identity always has a text label, never colour alone.
- Charts: thin marks, 2px lines, recessive grid, a reference line for the median with a label, a hover tooltip
  on every plot (`ChartTooltip` from `components/ui/chart`), a legend whenever there are two or more series,
  one y axis only. `number-flow` for figures that change.
- Headings: page h1 comes from `PageHeader`, section h2 from `Section`. No eyebrows.
- Every interactive element is reachable by keyboard and has a visible focus ring
  (`outline-none focus-visible:ring-2 focus-visible:ring-ring`).
- `data-testid` on anything a test needs.

## 6. File ownership (strict, no overlaps)

| Builder | Owns | May create |
|---|---|---|
| A | `src/screens/site/IndexHub.tsx`, `Chart.tsx`, `SectorDetail.tsx` | `src/components/site/hub/`, `src/components/site/chart/`, `src/components/site/sector/` |
| B | `src/screens/site/Companies.tsx`, `Firms.tsx`, `FirmDetail.tsx`, and `src/screens/Result.tsx` (enrichment only) | `src/components/site/companies/`, `src/components/site/firms/`, `src/components/result/` new files only |
| C | `src/screens/site/PublicComps.tsx`, `Methodology.tsx`, `Essay.tsx` | `src/components/site/comps/`, `src/components/site/methodology/`, `src/components/site/essay/` |

Shared, read-only for all three: everything directly in `src/components/site/*.tsx` and `index.ts`, `src/lib/*`,
`src/App.tsx`, `src/screens/site/index.ts`, `src/index.css`, `src/data/**`, `scripts/**`, `src/components/ui/*`
(you may ADD a new shadcn file there with the CLI, you may not edit an existing one), `Landing.tsx`,
`SectionNav.tsx`, this file.

Another agent has been committing to `src/screens/Result.tsx`, `src/components/result/*` and the chart tooltip
files during the foundation work. Builder B: re-read Result.tsx right before each edit and keep edits small.

If you need a shared change (a new query key, a new data field, a prop on a shared component, a bug in one):
do NOT edit the shared file. Work around it locally if you can (wrap the component in your own folder), finish
your page, and list the change you need in your final report under "Shared changes requested", with the file,
the exact change and why. The owner applies those in one pass after all three builders finish.

Need a chart two builders would both use (for example the quadrant scatter appears on the hub, the Chart page
and the essay)? Builder A builds it in `src/components/site/chart/` with a clean props API. Builders B and C
may import it once A's first commit lands, but must not edit it; until then, draw your own small version in
your own folder and say so in your report.

## 7. Definition of done, per page

- Renders with real data, a loading state and an empty or not-found state.
- All view state round-trips through the URL: reload and Back restore it.
- Screenshots at 1440 and 390 looked at; no horizontal scroll at 390.
- Zero requests to other hosts (check with a Playwright request listener), zero console errors.
- `npx tsc --noEmit -p tsconfig.app.json` passes.
- No en or em dashes in the diff: `git diff | grep -n $'[\u2013\u2014]'` prints nothing.
- Prose is ours, with a `SourceNote` to the matching page.
- Report: what you built, screenshots you looked at, shared changes requested, anything unverified.

# AI Transformation Index, rebuilt as a lead tool

A concept redesign of [ai-transformation.fyi](https://ai-transformation.fyi), Ciridae's public index of AI readiness scores for investor-backed companies.

- **Live site:** https://ai-index-concept.vercel.app
- **Launch film (83 s):** https://drive.google.com/file/d/1qRnAyIdWyDMMDRiD_iyeVXMl_7sriPIc/view (download for full quality; the Drive player streams a lighter copy)
- **Status:** concept work. Not an official Ciridae property and not affiliated with Ciridae. Index data is Ciridae's, taken from ai-transformation.fyi. Anything this project produced itself (public-company scores, the self-assessment, the profit estimate) is labelled as such wherever it appears.

---

## Contents

1. [The idea in one paragraph](#1-the-idea-in-one-paragraph)
2. [What a visitor can do](#2-what-a-visitor-can-do)
3. [Where every number comes from](#3-where-every-number-comes-from)
4. [How the scores are calculated](#4-how-the-scores-are-calculated)
5. [Companies like yours: how matching works](#5-companies-like-yours-how-matching-works)
6. [The nine-question self-assessment](#6-the-nine-question-self-assessment)
7. [The profit estimate, step by step](#7-the-profit-estimate-step-by-step)
8. [The 12 public companies scored from their 10-Ks](#8-the-12-public-companies-scored-from-their-10-ks)
9. [Known limits](#9-known-limits)
10. [Repository map](#10-repository-map)
11. [Running, rebuilding and deploying](#11-running-rebuilding-and-deploying)
12. [The launch film](#12-the-launch-film)
13. [Privacy and what the site sends](#13-privacy-and-what-the-site-sends)
14. [Glossary](#14-glossary)

---

## 1. The idea in one paragraph

The original site is a research index: a well-made databook of 5,976 companies, their firms and sectors. It does not give a visitor a reason to act. This version keeps the whole index but puts a free tool in front of it, in the style of HubSpot's or Semrush's graders: a company enters something it already knows (its name, or its sector, revenue and headcount), gets a personal result in under two minutes (an AI score, where it stands, and a rough dollar figure for what AI could add to profit), and the natural next step is to talk to Ciridae.

## 2. What a visitor can do

There are three ways to a score. All three end on the same result page.

| Way in | What the visitor gives | What they get | Whose numbers |
|---|---|---|---|
| **Already in the index** | Company name (search) | Ciridae's published AI score, Durability, Opportunity, the nine ratings against the sector median, percentile, quadrant | Ciridae's |
| **Not listed: companies like yours** | Sector, annual revenue, headcount | The public companies in that sector, matched on revenue per employee and labelled by closeness. Answering five questions then gives an estimate of their own | Lookalike scores are this project's AI estimates. The visitor's Durability is their own answers |
| **Nine questions** | Nine multiple-choice answers | A self-assessed score on the same framework and the same arithmetic | The visitor's own |

Every result page then has:

- **What AI could add to profit:** an editable calculator (section 7).
- **Take this result to Ciridae:** a copyable link that carries the whole result, and a button to Ciridae's contact page.

Behind the tool, the full index stays browsable:

| Page | Address | What it shows |
|---|---|---|
| Landing | `#/` | 3D logo, light pillar, search |
| Index hub | `#/index` | Headline figures; tabs for Overview (scroll story over a map of every company), Sectors, Firms, Data explorer with CSV download |
| Companies | `#/companies` | Every company, filterable by firm, sector and industry, sortable, downloadable |
| Firms | `#/firms`, `#/firms/{slug}` | 161 investment firms ranked by the average AI score of their holdings; a page per firm |
| Sector | `#/sectors/{slug}` | One of the 27 sectors against the index |
| Chart | `#/chart` | All 5,947 scored companies as dots, re-arranged by quadrant map, sector, firm or AI score |
| Public comps | `#/public-comps` | Ciridae's 1,004 listed comparables with market data, plus this project's 12 scored companies in a separate, labelled section |
| Methodology | `#/methodology` | The framework, the formulas, and what this project adds |
| On Transformation | `#/on-transformation` | Ciridae's essay charts |
| A company | `#/result?c={slug}` | Result page for an index company |
| A public company | `#/result?p={TICKER}` | Result page for one of the 12, e.g. `#/result?p=ROL` |
| Companies like yours | `#/result?v=field-services&rev=40&head=220` | Lookalike result for a $40M, 220-person field services company |

Every result's state lives in its address, so a copied link reopens exactly the same result.

## 3. Where every number comes from

| Data | Source | How it gets into the site |
|---|---|---|
| Company list, firms, sectors, industries, Durability, Opportunity, AI score | ai-transformation.fyi's published JSON (`/data/v1/`) | `app/scripts/fetch-site-data.py` downloads it at build time into `app/data-raw/site/`, then writes compact files into `app/src/data/site/` |
| The nine ratings per company (D1 to D5, O1 to O4) | The same site's 161 per-firm data files | Same script. Only the nine numbers are kept |
| Index statistics (5,976 companies, 5,947 scored, 161 firms, 27 sectors, 149 industries, medians, quadrant counts) | Computed from the above | Same script |
| Public comparables and their market data | ai-transformation.fyi's comps files | Same script |
| 12 public-company scores | This project: an AI model reading each 10-K (section 8) | `research/10k-scoring/public.json` copied to `app/src/data/public.json` |
| Public-company financials (revenue, margins, headcount, receivable days) | SEC XBRL company facts | `research/10k-scoring/financials.py` |
| Profit estimate inputs | Placeholders, or the company's own ratings where it has them (section 7) | `app/src/lib/estimator.ts` |

The index data in the site was fetched on 2 December 2026. The published scores are reproduced exactly: recomputing Durability and Opportunity from the nine ratings matches Ciridae's published values for all 5,947 scored companies.

## 4. How the scores are calculated

This is Ciridae's framework, unchanged.

**The nine ratings.** Each is a whole number from 0 to 10, higher is better.

| Code | Ciridae's name | Plain question |
|---|---|---|
| D1 | Market Substitutability | Can AI do the job instead of you? |
| D2 | Profit Pool Migration | Does the money stay with you? |
| D3 | Barrier to Entry | How hard are you to copy? |
| D4 | Disintermediation Exposure | Can customers route around you? |
| D5 | Switching Costs | How slow are customers to leave? |
| O1 | AI Applicability | How much of the work is information work? |
| O2 | Improvement Magnitude | How much faster or cheaper could it get? |
| O3 | Transformation Upside | Does AI open new business? |
| O4 | Domain Intelligence | How much is the know-how worth? |

**The two scores.**

- Durability = (D1 + D2 + D3 + D4 + D5) / 5 x 10, on 0 to 100.
- Opportunity = (O1 + O2 + O3 + O4) / 4 x 10, on 0 to 100.

**The AI score.**

- AI score = square root of (Durability x Opportunity).
- Worked example: Durability 90, Opportunity 40 gives square root of 3,600 = 60.
- Why multiply: a lopsided company scores below a balanced one with the same average. 65 and 65 gives 65.0; 90 and 40 gives 60.0; 100 and 30 gives 54.8. A company has to be strong on both.

**The four groups.** The index is split at its medians: Durability 66, Opportunity 52.5. A company exactly on a median counts as above it.

| Group | Durability | Opportunity | Companies |
|---|---|---|---|
| Star | at or above 66 | at or above 52.5 | 911 |
| Fortress | at or above 66 | below 52.5 | 2,255 |
| Hail Mary | below 66 | at or above 52.5 | 2,205 |
| Cooked | below 66 | below 52.5 | 576 |

The group names are Ciridae's. On a company's result page, the group is labelled "our grouping, not a Ciridae label", because the site applies the split itself.

**Percentile.** The share of the 5,947 scored companies with a strictly lower AI score, rounded to a whole percent and never shown as 0 or 100.

## 5. Companies like yours: how matching works

For a company that is not in the index. Code: `app/src/lib/public-data.ts`, function `comparables`.

1. **Sector first.** The visitor picks field services, construction or industrial distribution (the sectors with scored public companies), or "something else", which goes to the nine questions.
2. **Revenue per employee.** Revenue divided by headcount says what kind of business it is: low means selling labor, high means moving product. It is the one signal both sides have, since every owner knows their revenue and headcount and public companies must publish theirs.
3. **Ranking.** Each public company in the sector is scored by distance = |ln(their revenue per employee / yours)| + 0.1 x |ln(their revenue / yours)|. Revenue per employee dominates; size is a light tie-breaker. Up to four are shown. If a sector had fewer than three, the list would be topped up from other sectors; today each sector has three to five.
4. **Labels**, from the revenue-per-employee ratio:

| Label | Their revenue per employee vs yours |
|---|---|
| Close match | within 1.25x either way |
| Similar | within 2x |
| Loose match | more than 2x apart |

5. **Your own estimate.** The visitor answers the five Durability questions. Their Durability is their own answers (section 6). Their Opportunity is the median Opportunity of the matched companies, which is borrowed because Opportunity depends mostly on the kind of work, which similar companies share. Or they answer four more questions and use their own Opportunity too.

Worked example, $40M revenue and 220 people in field services ($182K per employee): Rollins ($171K) is a close match, Cintas ($234K) similar, ABM ($77K) loose.

## 6. The nine-question self-assessment

Code: `app/src/lib/assessment.ts`.

- Nine questions, one per rating, each with five answers ordered worst to best, written from Ciridae's published rating bands.
- Each answer stands for the middle of one band:

| Answer | 1st | 2nd | 3rd | 4th | 5th |
|---|---|---|---|---|---|
| Rating | 1.5 | 3.5 | 5.5 | 7.5 | 9.5 |

- Then the same arithmetic as section 4. Worked example: Durability answers 5th, 4th, 4th, 3rd, 4th give 9.5, 7.5, 7.5, 5.5, 7.5, average 7.5, Durability 75. Opportunity answers 2nd, 3rd, 2nd, 3rd give 4.5, Opportunity 45. AI score = square root of (75 x 45) = 58.1.
- Consequences: a self-assessed score runs from 15 to 95, never 0 or 100. One answer step moves Durability by exactly 4 points and Opportunity by 5.
- It is the visitor grading their own business, so it is labelled "self-assessed, directional".

## 7. The profit estimate, step by step

Code: `app/src/lib/estimator.ts`, function `estimate`. Every input can be edited on the page.

**The idea.** AI speeds up part of each employee's work. With headcount held flat, the time it frees is filled with more of the same work, so revenue per employee rises. The margin earned on that added revenue is the profit gain.

**Inputs.**

| Input | Default | Where it comes from |
|---|---|---|
| Annual revenue | blank | Visitor; a public company's 10-K |
| Headcount | blank | Visitor; a public company's 10-K |
| EBITDA margin | 12% | Placeholder; a public company's filings; the median of the matched companies |
| Loaded cost per employee | $85K | Placeholder |
| Share of work AI can touch | 30% | Placeholder; set from the company's O1 rating where it has one |
| Improvement on that work | 30% | Placeholder; set from the company's O2 rating where it has one |
| Margin on added revenue | 30% | Placeholder. Higher than the company's overall margin because the staff are already paid |
| Receivable days removed | 5 | Placeholder |
| Valuation multiple | 10x | Placeholder |

Two fixed rules, not inputs: half of the full gain is counted in year one (rollout), and the revenue lift counted is capped at 10%.

**Calculation, worked for $40M revenue and 220 people on defaults.**

| Step | Formula | Result |
|---|---|---|
| Revenue per employee today | 40,000,000 / 220 | $182K |
| Time freed per employee | 30% x 30% x 0.5 | 4.5% |
| Revenue lift | 1 / (1 - 0.045) - 1, capped at 10% | 4.7% |
| Revenue per employee after | $182K x 1.047 | $190K |
| Added revenue | $40M x 4.7% | $1.9M |
| **Year-one EBITDA gain** | $1.9M x 30% | **$565K** |

Why 1 / (1 - time freed): the old workload now fits in 95.5% of the time, so 100 / 95.5 = 1.047 times as much fits in a full day. Equivalently, new revenue = old revenue / (1 - time freed).

**Side figures, shown but never added to the gain:** capacity redeployed (headcount x loaded cost x time freed, with labor cost held at or below revenue minus EBITDA), people-equivalents freed (headcount x time freed), value at the multiple (gain x multiple), and cash released (revenue / 365 x receivable days removed).

**Ratings to inputs.** For a company with ratings, O1 and O2 set the first two inputs by mapping each rating onto the same answer bands as the self-assessment (`percentFromRating`): rating 1.5 maps to 5%, 3.5 to 17.5%, 5.5 to 37.5%, 7.5 to 62.5%, 9.5 to 85%, linear in between.

## 8. The 12 public companies scored from their 10-Ks

Folder: `research/10k-scoring/`.

| Sector | Company | Ticker | Durability | Opportunity | AI score (estimated) |
|---|---|---|---|---|---|
| Field services | Cintas | CTAS | 82.0 | 37.5 | 55.5 |
| Field services | Rollins | ROL | 76.0 | 37.5 | 53.4 |
| Field services | ABM Industries | ABM | 68.0 | 35.0 | 48.8 |
| Construction | Limbach Holdings | LMB | 78.0 | 47.5 | 60.9 |
| Construction | EMCOR Group | EME | 78.0 | 42.5 | 57.6 |
| Construction | Comfort Systems USA | FIX | 74.0 | 42.5 | 56.1 |
| Construction | IES Holdings | IESC | 76.0 | 40.0 | 55.1 |
| Construction | Sterling Infrastructure | STRL | 76.0 | 35.0 | 51.6 |
| Industrial distribution | Fastenal | FAST | 78.0 | 47.5 | 60.9 |
| Industrial distribution | W.W. Grainger | GWW | 68.0 | 50.0 | 58.3 |
| Industrial distribution | Watsco | WSO | 66.0 | 45.0 | 54.5 |
| Industrial distribution | DXP Enterprises | DXPE | 64.0 | 45.0 | 53.7 |

**How they were made.**

1. `fetch.py`: finds each company's latest 10-K on SEC EDGAR, extracts the text, and saves raw financial facts to `data/`.
2. `fulltext.py`: extracts three sections in full, with no cut-off: Item 1 (Business), Item 1A (Risk Factors) and Item 7 (Management's Discussion and Analysis). Output in `text_full/`. Watsco publishes its Item 7 in Exhibit 13, which was fetched separately.
3. Calibration: `calibration/fetch_examples.py` collected Ciridae's own published ratings for 25 private companies in the same three sectors (`calibration/ciridae_examples.json`, summarised in `ciridae_calibration.md`). These anchor the scale: a public company doing the same kind of work should land near Ciridae's ratings for its private peers unless its filing gives a reason to differ.
4. Scoring: an AI model (Claude) read the whole of each company's three sections together with Ciridae's published methodology (`rubric.txt`) and the calibration set, and gave each of the nine factors a whole-number rating with a one-sentence rationale and a verbatim supporting quote from the filing. It was told to discount boilerplate risk language, which lawyers write to overstate risk. Every quote was checked as exact text in the filing. Output: `scores_full/{TICKER}.json`.
5. `financials.py`: pulls revenue, operating income, depreciation and amortization, gross profit, SG&A and receivables from SEC XBRL, all for the same fiscal year as revenue. EBITDA is approximated as operating income plus the larger of the combined D&A tag or depreciation plus intangible amortization.
6. Everything is merged into `public.json`, which the site reads.

**Earlier versions, kept for comparison.**

| Files | Version |
|---|---|
| `public_v1_uncalibrated.json`, `scores_v1_uncalibrated/`, `text_v1/` | First run, no calibration |
| `public_before_fulltext.json`, `scores/`, `text/` | Calibrated, but read only Item 1 and the first 30,000 characters of Item 1A |
| `public_before_fin_fix.json` | Before financials were aligned to one fiscal year |
| `public.json`, `scores_full/`, `text_full/` | Current: full three sections |

**How reliable.** Moving from the truncated read to the full read changed the AI score by 5.6 points on average (largest 9.9, IES Holdings); 65 of 108 ratings moved, almost all by one point. That figure mixes run-to-run variation with the effect of reading more text, so it is an upper bound on pure noise. Read the scores as roughly plus or minus 5. Against Ciridae's ratings for private peers, Durability now sits within about 2 points in field services and construction; industrial distribution Durability runs about 10 points higher than Ciridae's peers.

**How they are labelled on the site.** "AI-estimated from 10-K filings, not Ciridae's scores" wherever they appear; kept out of every index statistic, median and count; shown on the map without a quadrant verdict.

## 9. Known limits

- **Public-company scores are estimates** from one model, about plus or minus 5 points.
- **Lookalikes match business model, not size.** Listed companies run from $650M to $18B in revenue; a typical private company in the index is far smaller. A stronger version would match the visitor against Ciridae's own scored companies in the same industry (hundreds per sector, real scores, similar size), and keep public companies for the financial side, where they are the only source of real margins.
- **Only three sectors have public lookalikes.** Other visitors go to the nine questions.
- **The profit estimate is a best case** built on placeholders. It assumes freed time is filled with paid work; a business that cannot sell more gains less. The real version should use Ciridae's measured results from client work.
- **The self-assessment is directional**: one person's answers in place of an analyst's research.
- **Observation worth raising:** Ciridae's own target sectors score low on Opportunity in Ciridae's own framework (all 12 public companies, and most of the 25 private peers, sit below the 52.5 median). That is a messaging question for a firm selling AI transformation into those sectors.

## 10. Repository map

```
app/                         the site (Vite, React 19, TypeScript, Tailwind v4, shadcn/ui on Base UI)
  src/screens/               Landing, Result, Assess (questions), Like (companies like yours)
  src/screens/site/          IndexHub, Companies, Firms, FirmDetail, SectorDetail, Chart, PublicComps, Methodology, Essay
  src/components/            shared UI; result/ holds the result-page parts (Estimator, Charts, SectionNav, Evidence)
  src/lib/                   assessment.ts, estimator.ts, public-data.ts, index-data.ts, site-data.ts, route.ts
  src/data/                  generated data the site reads (index, firms, sectors, comps, sub-scores, public.json)
  scripts/fetch-site-data.py downloads and compacts the index data
  scripts/build-data.py      older parser for a saved companies table (expects prototypes/transform/build/src/)
  data-raw/                  raw downloads from ai-transformation.fyi (about 18 MB)
  vercel.json                deployment settings, including the no-index header
research/10k-scoring/        the 12 public-company estimates (section 8)
video/                       the launch film (section 12)
prototypes/                  first static hero and redesign pages, before the React app
```

## 11. Running, rebuilding and deploying

Requirements: Node 20 or newer, npm, Python 3 and curl (for the data scripts).

```
cd app
npm install
npm run dev          # local site
npm run build        # type-check and production build into app/dist
```

Refresh the index data from ai-transformation.fyi:

```
cd app
python3 scripts/fetch-site-data.py              # fetch, then build the compact files
python3 scripts/fetch-site-data.py --offline    # rebuild from data-raw without fetching
```

Re-run the public-company pipeline (Python 3 and curl; SEC asks for a contact in the User-Agent, set in each script):

```
cd research/10k-scoring
python3 fetch.py          # latest 10-K text and raw facts
python3 fulltext.py       # full Items 1, 1A and 7
python3 financials.py     # year-aligned financials into public.json
```

Scoring itself (step 4 of section 8) was done by an AI model and is not a script. Copy `research/10k-scoring/public.json` to `app/src/data/public.json` after any change.

Deployment: the site is a static build hosted on Vercel (`app/vercel.json`). Pages carry `noindex, nofollow`, so search engines do not list it; anyone with the link can open it.

## 12. The launch film

Folder: `video/`. Built with [Remotion](https://www.remotion.dev) 4: React components rendered frame by frame. 1920x1080, 30 fps, 83 seconds.

**The idea: "You are one dot."** The landing logo breaks into 5,947 dots and one is blue: the viewer's company. The film follows that one dot: the search finds it, it opens into the score ring, it is located on the real map, it sits among companies like it, it closes the nine-question ring, it grows beside the profit figure, and on the final musical hit it flies into the constellation logo and becomes its one blue star.

**How it was made.**

- **Footage** is the real site, captured by `capture-v10.cjs` with Playwright. Scrolling scenes are frame-stepped: the page is moved to an exact position for each frame and photographed, with a virtual clock driving the page's own animations, so motion is perfectly even. Clips are in `video/public/` (`v6_` to `v10_` prefixes are successive capture rounds). Earlier capture scripts are in `video/film-scripts/`.
- **Motion graphics** (dots, search bar, score ring, rows, profit card, nine-segment ring, end card) are drawn natively in `video/src/graphics/` using the site's own font, colours and logo geometry.
- **Composition**: `video/src/Launch.jsx`, with scene timing in `src/timing.json` and `src/scenes.json`. Every cut sits on the music's beat grid (0.5 s from 11.0 s; drop at 11.0, the beat returns at 59.0, final hit at 78.5).
- **Process.** `RESEARCH.md` (craft brief from published sources), `TREATMENT.md` (ten real launch films studied frame by frame, and the concept), then six rounds of rebuilds, each scored by a fresh, independent critic that had not seen the previous review: `CRITIQUE.md` to `CRITIQUE6.md`, plus a finishing pass `EDGES.md`. Scores by round: 5.0, 6.5, 7.6, 7.9, 8.0, 8.2, then the finishing pass. Evidence frames are in `video/out/`.

**Rendering it yourself.** The music is a third-party track and is not in this repository. Put any 84-second track at `video/public/haul_end.m4a`, then:

```
cd video
npm install
npx remotion studio src/index.js                      # preview
npx remotion render src/index.js Launch out/launch.mp4  # render
```

To re-capture footage, run the site locally on port 5177 (`npm run dev -- --port 5177` in `app/`), then `node capture-v10.cjs <path to a Chromium or Chrome binary>`.

## 13. Privacy and what the site sends

- The site makes no requests to any other server. All data is bundled at build time. No analytics, no tracking, no form submissions.
- A result's inputs (revenue, headcount, answers) exist only in the page address. Nothing is stored anywhere.
- "Talk to Ciridae" opens Ciridae's own contact page (from a result page) or an email to Ciridae's public address (from the site header). Nothing is sent from this site; the visitor pastes their result link into their message if they want to.

## 14. Glossary

| Term | Meaning |
|---|---|
| Durability | How well a business holds its customers and profit once AI reshapes its industry. 0 to 100 |
| Opportunity | How much better the business could get by using AI itself. 0 to 100 |
| AI score | Square root of Durability x Opportunity |
| Star, Fortress, Hail Mary, Cooked | Ciridae's four groups, split at the index medians |
| Margin of safety | Durability minus Opportunity (from Ciridae's essay) |
| Vertical / sector | One of Ciridae's 27 top-level industry groups |
| Public comps | Listed companies Ciridae matches to each sector and industry, with market data |
| Lookalikes | This project's matching of a private company to the 12 scored public companies |
| EBITDA | Earnings before interest, taxes, depreciation and amortization |
| 10-K | A US public company's annual report to the SEC |
| Item 1, 1A, 7 | The 10-K's Business, Risk Factors, and Management's Discussion and Analysis sections |
| XBRL | Machine-readable financial data filed with the SEC alongside the 10-K |

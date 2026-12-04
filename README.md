# AI Transformation Index, rebuilt as a lead tool

A concept redesign of [ai-transformation.fyi](https://ai-transformation.fyi), Ciridae's index of AI readiness scores for 5,947 investor-backed companies. The original site is a research index. This version turns it into a free tool that brings a company from "what is my score?" to "talk to Ciridae".

**Live:** https://ai-index-concept.vercel.app

Concept work only. Not an official Ciridae property and not affiliated with Ciridae. Index data comes from ai-transformation.fyi; everything labelled as an estimate was produced here.

## What it does

A company gets its AI score three ways, and every way ends on the same result page:

1. **Already in the index.** Search the company and see Ciridae's published score, the nine ratings behind it, and where it sits among all scored companies.
2. **Not listed: companies like yours.** Enter sector, revenue and headcount. The page shows public companies in the same sector, matched on revenue per employee and labelled close, similar or loose. Five durability questions turn that into an estimate of your own.
3. **Nine questions.** A self-assessment on the same nine factors and the same arithmetic.

Each result page then shows a rough profit estimate (revenue per employee rises as AI frees working time, at a stated margin) and a way to reach Ciridae. Behind the tool, the full index is browsable: companies, firms, sectors, a chart of every company, public comparables and the methodology.

## The scoring, briefly

- Nine ratings from 0 to 10: five for Durability, four for Opportunity.
- Durability and Opportunity are each the average of their ratings times ten.
- AI score = square root of (Durability x Opportunity), so a company has to be strong on both.
- Groups split at the index medians (Durability 66, Opportunity 52.5): Star, Fortress, Hail Mary, Cooked.

## Repository

| Folder | What it is |
|---|---|
| `app/` | The site. Vite, React, TypeScript, Tailwind, shadcn/ui. Data is fetched at build time by `app/scripts/`; the deployed site makes no requests to any other server. |
| `research/10k-scoring/` | The public-company estimates. 12 companies in field services, construction and industrial distribution, rated on the nine factors by an AI model from the full business, risk factor and management discussion sections of each 10-K, calibrated on Ciridae's own ratings for 25 comparable private companies. Financials come from SEC XBRL data. |
| `video/` | The launch film, built in Remotion from frame-stepped captures of the real site (`video/public/`). The markdown files are the research, treatment and the independent critiques each round was rebuilt from; `video/out/` holds their evidence frames, and `video/film-scripts/` the earlier capture scripts. |
| `prototypes/` | The first static versions of the hero and the redesign, before the React app. |

### Run the site

```
cd app
npm install
npm run dev
```

### Notes and limits

- **Public-company scores are AI estimates, not Ciridae's.** Two independent runs differed by about 5 points on average, so treat them as ranges. They are kept out of every index statistic.
- **Lookalikes match on business model, not size.** Listed companies are far larger than a typical private company. Matching against Ciridae's own scored companies by industry would give more and closer peers.
- **The profit estimate is illustrative.** Its inputs are placeholders except where a company's own ratings set them; it is a best case that assumes freed time is filled with paid work.
- **Not included here:** the deployment token, installed dependencies, the film's music (a third-party track), the third-party launch films that were studied for reference, and rendered video files (too large for git). The finished film is linked separately. To re-render it, add a track at `video/public/haul_end.m4a` and run `npx remotion render src/index.js Launch` in `video/`.

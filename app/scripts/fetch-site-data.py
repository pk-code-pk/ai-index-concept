"""Fetch the generated JSON files behind ai-transformation.fyi and write compact, typed data for the site pages.

    python3 scripts/fetch-site-data.py            fetch, then build
    python3 scripts/fetch-site-data.py --offline  rebuild from the raw copies already on disk

Raw copies land in data-raw/site/ (git-ignored, about 18 MB). The app never talks to the network: it only
reads what this script writes into src/data/site/ (and src/data/companies.json plus landing.json, which keep
their old shape so src/lib/index-data.ts is untouched).

What is kept: names, numbers and structure. What is dropped on purpose: every piece of Ciridae prose
(rationales, summaries, descriptions, match notes), people (deal partners), ids, logos and image links.

Sub-score ratings (D1..D5, O1..O4, each a whole number up to 10) are not in any of the files above. They sit inside the 161
per-firm payloads, next to Ciridae's rationale text. Those payloads are read once, in memory, and only the nine
numbers per company are kept: the payload itself is never written to disk. The numbers are cached in
data-raw/site/subscores-cache.json, so later runs reuse them without a request.

    python3 scripts/fetch-site-data.py --subscores-only     only the sub-score step (fetches if there is no cache)
    python3 scripts/fetch-site-data.py --refresh-subscores  full run, and read the 161 firm payloads again

This Mac's Python has no CA bundle, so downloads go through curl. At most 3 requests a second.
"""
import collections, datetime, email.utils, json, math, os, re, statistics as st, subprocess, sys, time, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(HERE, "..")
RAW = os.path.join(APP, "data-raw", "site")
OUT = os.path.join(APP, "src", "data", "site")
OLD = os.path.join(APP, "src", "data")
BASE = "https://ai-transformation.fyi/data/v1/"
FILES = [
    "generated/companies-summary.json",
    "generated/company-scores.json",
    "generated/firms-index.json",
    "generated/filter-options.json",
    "generated/stats.json",
    "generated/essay-charts.json",
    "comps/by-vertical.json",
    "comps/quintile-timeline.json",
    "comps/runtime-latest.json",
]
QUADS = ["Star", "Fortress", "Hail Mary", "Cooked"]  # order used by every quad array below
ESSAY_KIND = {"star": 0, "fortress": 1, "hailMary": 2, "cooked": 3}
EXPECT = {"companies": 5976, "scored": 5947, "firms": 161, "verticals": 27, "medD": 66, "medO": 52.5}
SUB_KEYS = [  # field names in the firm payloads, in the order every ratings array below uses
    "d1_market_substitutability", "d2_profit_pool_migration", "d3_structural_protection", "d4_disintermediation_exposure", "d5_moat_durability",
    "o1_ai_applicability", "o2_improvement_magnitude", "o3_transformation_upside", "o4_domain_intelligence_amplification",
]
SUB_CACHE = os.path.join(RAW, "subscores-cache.json")


def raw_path(name):
    return os.path.join(RAW, name.replace("/", "_"))


def fetch():
    os.makedirs(RAW, exist_ok=True)
    for name in FILES:
        dest = raw_path(name)
        cmd = ["curl", "-sL", "--compressed", "--fail", "-A", "Mozilla/5.0", "-D", dest + ".headers", "-o", dest, BASE + name]
        code = subprocess.run(cmd).returncode
        if code != 0:
            sys.exit(f"fetch failed ({code}): {name}")
        print(f"fetched {name:42s} {os.path.getsize(dest):>10,d} bytes")
        time.sleep(0.4)  # stays under 3 requests a second


def load(name):
    with open(raw_path(name), encoding="utf-8") as f:
        return json.load(f)


def modified(name):
    """Last-Modified of a raw file as an ISO date, or None."""
    try:
        for line in open(raw_path(name) + ".headers", encoding="utf-8", errors="replace"):
            if line.lower().startswith("last-modified:"):
                return email.utils.parsedate_to_datetime(line.split(":", 1)[1].strip()).date().isoformat()
    except OSError:
        pass
    return None


def clean(s):
    """The app shows no en or em dashes, so the few strings that carry one get a hyphen."""
    if s is None:
        return None
    s = re.sub("[\u2012-\u2015]", "-", str(s)).strip()
    return s or None


def slugify(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def r1(x):
    return None if x is None else round(float(x), 1)


def r2(x):
    return None if x is None else round(float(x), 2)


def num(x):
    """Whole numbers stay whole so the files stay small."""
    if x is None:
        return None
    x = float(x)
    return int(x) if x == int(x) else x


def quad_index(d, o, med_d, med_o):
    # ties go up, exactly as quadrantOf() in src/lib/index-data.ts
    return (0 if o >= med_o else 1) if d >= med_d else (2 if o >= med_o else 3)


def short_hq(s):
    """Some rows hold a full street address. Keep the last three parts: city, region, country."""
    s = clean(s)
    if not s:
        return None
    parts = [p.strip() for p in s.split(",") if p.strip()]
    return ", ".join(parts[-3:])[:64]


def dump(name, data, folder=OUT):
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    return os.path.getsize(path)


def build():
    summary = load("generated/companies-summary.json")["companies"]
    scores = {c["id"]: c for c in load("generated/company-scores.json")["companies"]}
    firms_index = load("generated/firms-index.json")["firms"]
    options = load("generated/filter-options.json")
    published = load("generated/stats.json")
    essay_raw = load("generated/essay-charts.json")
    comps_raw = load("comps/by-vertical.json")["verticals"]
    timeline = load("comps/quintile-timeline.json")
    runtime = load("comps/runtime-latest.json")

    # ---- lookups shared by every file
    firm_order = [f["slug"] for f in firms_index]
    firm_at = {s: i for i, s in enumerate(firm_order)}
    firm_slug_by_name = {clean(f["name"]): f["slug"] for f in firms_index}
    vertical_names = [v["name"] for v in options["verticals"]]  # 27, largest first
    vertical_at = {n: i for i, n in enumerate(vertical_names)}
    vertical_slug = {n: slugify(n) for n in vertical_names}
    industry_names = [clean(i["name"]) for i in options["industries"]]
    industry_at = {n: i for i, n in enumerate(industry_names)}

    # ---- companies: one array per company, columns named in `cols`
    scored = [c for c in summary if c.get("ciridae_ai_score") is not None]
    med_d = num(st.median(c["durability_score"] for c in scored))
    med_o = num(st.median(c["opportunity_score"] for c in scored))
    rows, old_rows = [], []
    for c in summary:
        extra = scores.get(c["id"], {})
        primary = c["firm_slug"]
        co = [firm_at[f["slug"]] for f in c["firms"] if f["slug"] != primary]
        slug = urllib.parse.quote(c["slug"], safe="")  # same spelling as the links on the source site
        name = clean(c["name"])
        d, o = num(c.get("durability_score")), num(c.get("opportunity_score"))
        score = r1(c.get("ciridae_ai_score"))
        v, ind = c.get("vertical"), clean(c.get("fmp_industry"))
        rows.append([
            slug, name, firm_at[primary], co,
            vertical_at[v] if v else None,
            industry_at[ind] if ind else None,
            short_hq(extra.get("headquarters")), clean(c.get("domain")),
            d, o, score,
            r1(c.get("avg_comp_return_6m")), r1(c.get("avg_comp_return_since_cowork")),
        ])
        old_rows.append([slug, name, clean(c["firm_name"]), None if d is None else float(d), None if o is None else float(o), score])

    companies = {
        "cols": ["slug", "name", "firm", "co", "vertical", "industry", "hq", "domain", "d", "o", "score", "ret6m", "retCowork"],
        "firms": [[f["slug"], clean(f["name"])] for f in firms_index],
        "verticals": [[vertical_slug[n], n] for n in vertical_names],
        "industries": industry_names,
        "rows": rows,
    }

    # ---- per-company helpers for the roll-ups
    def members(pred):
        return [c for c in summary if pred(c)]

    def rollup(cs):
        sc = [c for c in cs if c.get("ciridae_ai_score") is not None]
        quad = [0, 0, 0, 0]
        for c in sc:
            quad[quad_index(c["durability_score"], c["opportunity_score"], med_d, med_o)] += 1
        if not sc:
            return {"scored": 0, "quad": quad}
        ds, os_, ss = [c["durability_score"] for c in sc], [c["opportunity_score"] for c in sc], [c["ciridae_ai_score"] for c in sc]
        return {
            "scored": len(sc),
            "medD": num(st.median(ds)), "meanD": r1(st.mean(ds)),
            "medO": num(st.median(os_)), "meanO": r1(st.mean(os_)),
            "medScore": r1(st.median(ss)), "meanScore": r1(st.mean(ss)),
            "gap": r1(st.mean(ds) - st.mean(os_)),  # margin of safety: durability minus opportunity
            "quad": quad,
        }

    # ---- firms: the published profile plus roll-ups over every company the firm is linked to
    firms, firm_mean_drift = [], 0.0
    for f in firms_index:
        cs = members(lambda c, s=f["slug"]: any(x["slug"] == s for x in c["firms"]))
        roll = rollup(cs)
        sectors = collections.Counter(c["vertical"] for c in cs if c.get("vertical"))
        if roll["scored"] and f.get("avg_score") is not None:
            firm_mean_drift = max(firm_mean_drift, abs(roll["meanScore"] - f["avg_score"]))
        firms.append({
            "slug": f["slug"], "name": clean(f["name"]),
            "aum": num(f.get("aum_billions")), "hq": clean(f.get("headquarters")), "website": clean(f.get("website")),
            "n": f["company_count"], "scored": roll["scored"], "dealTeam": f.get("deal_team_count"),
            "avgScore": r1(f.get("avg_score")), "medScore": roll.get("medScore"),
            "min": r1(f.get("score_min")), "max": r1(f.get("score_max")),
            "avgD": r1(f.get("avg_durability")), "avgO": r1(f.get("avg_opportunity")),
            "gap": None if f.get("avg_durability") is None else r1(f["avg_durability"] - f["avg_opportunity"]),
            "quad": roll["quad"],
            "sectors": [[vertical_slug[n], k] for n, k in sectors.most_common()],
        })
        assert len(cs) == f["company_count"], f["slug"]

    # ---- public comps by vertical, then industry segment (numbers only)
    comp_cols = ["ticker", "name", "exchange", "mcapB", "price", "beta", "pe", "ps", "evEbitda", "ret6m", "retCowork", "rank"]
    comps, comp_meta, tickers, listings = [], {}, set(), 0
    for v in comps_raw:
        segments = []
        for s in v["segments"]:
            listed = []
            for c in s["comps"]:
                tickers.add(c["ticker"])
                listed.append([
                    c["ticker"], clean(c["name"]), clean(c.get("exchange")), r2(c.get("market_cap_billions")), r2(c.get("last_price")),
                    r2(c.get("beta")), r1(c.get("trailing_pe")), r2(c.get("price_to_sales")), r1(c.get("ev_to_ebitda")),
                    r1(c.get("return_6m_pct")), r1(c.get("return_since_cowork_pct")), c.get("rank"),
                ])
            listings += len(listed)
            segments.append({
                "industry": clean(s["fmp_industry"]), "n": s["portfolio_company_count"],
                "avgD": r1(s.get("avg_durability")), "avgO": r1(s.get("avg_opportunity")),
                "move6m": r1(s.get("avg_price_move_6m")), "moveCowork": r1(s.get("avg_price_move_since_cowork")),
                "comps": listed,
            })
        slug = vertical_slug[v["vertical"]]
        comp_meta[slug] = {"n": sum(len(s["comps"]) for s in segments), "move6m": r1(v.get("avg_price_move_6m")), "moveCowork": r1(v.get("avg_price_move_since_cowork"))}
        comps.append({
            "slug": slug, "name": v["vertical"], "n": v["portfolio_company_count"],
            "avgD": r1(v.get("avg_durability")), "avgO": r1(v.get("avg_opportunity")),
            "move6m": r1(v.get("avg_price_move_6m")), "moveCowork": r1(v.get("avg_price_move_since_cowork")),
            "segments": segments,
        })
    public_comps = {"asOf": (runtime.get("generated_at") or "")[:10] or None, "cols": comp_cols, "verticals": comps}

    # ---- verticals (derived): counts, central scores, quadrant split, biggest sponsors, industries, top names
    verticals = []
    for n in vertical_names:
        cs = members(lambda c, n=n: c.get("vertical") == n)
        roll = rollup(cs)
        sponsors = collections.Counter(f["slug"] for c in cs for f in c["firms"])
        inds = collections.Counter(clean(c["fmp_industry"]) for c in cs if c.get("fmp_industry"))
        best = sorted((c for c in cs if c.get("ciridae_ai_score") is not None), key=lambda c: -c["ciridae_ai_score"])[:5]
        verticals.append({
            "slug": vertical_slug[n], "name": n, "n": len(cs), **roll,
            "firms": [[s, k] for s, k in sponsors.most_common(10)],
            "industries": [[i, k] for i, k in inds.most_common()],
            "top": [urllib.parse.quote(c["slug"], safe="") for c in best],
            "comps": comp_meta.get(vertical_slug[n]),
        })

    # ---- headline stats, small enough to load first on any page
    # "tenths" counts companies per 0.1 of AI score (index = score x 10): enough to rebuild the sorted
    # scores in the browser, so the percentile here is counted exactly as on the result page
    hist = {"score": [0] * 101, "d": [0] * 101, "o": [0] * 101, "tenths": [0] * 1001}
    cells = collections.Counter()
    for c in scored:
        hist["score"][min(100, math.floor(r1(c["ciridae_ai_score"])))] += 1  # same bins as index-data.ts
        hist["tenths"][round(r1(c["ciridae_ai_score"]) * 10)] += 1
        hist["d"][min(100, math.floor(c["durability_score"]))] += 1
        hist["o"][min(100, math.floor(c["opportunity_score"]))] += 1
        cells[(num(c["durability_score"]), num(c["opportunity_score"]))] += 1
    total = rollup(summary)
    stats = {
        "asOf": datetime.date.today().isoformat(),
        "sourceModified": modified("generated/companies-summary.json"),
        "companies": len(summary), "scored": len(scored), "firms": len(firms), "verticals": len(vertical_names), "industries": len(industry_names),
        "links": sum(len(c["firms"]) for c in summary), "multiFirm": sum(1 for c in summary if len(c["firms"]) > 1),
        "medD": med_d, "medO": med_o, "medScore": total["medScore"], "meanScore": r2(st.mean(c["ciridae_ai_score"] for c in scored)),
        "meanD": total["meanD"], "meanO": total["meanO"],
        "highOpp": published.get("high_opportunity_count"),  # published count of companies with opportunity of 60 or more
        "quad": total["quad"],
        "hist": hist,
        "cells": sorted([d, o, k] for (d, o), k in cells.items()),
        "comps": {"asOf": public_comps["asOf"], "verticals": len(comps), "segments": sum(len(v["segments"]) for v in comps), "listings": listings, "tickers": len(tickers)},
    }

    # ---- essay chart series. The essay was written on an older snapshot (5,425 companies), so its counts differ
    # from the live index on purpose. The two per-company scatters that only repeat the company table are dropped.
    def fslug(name):
        return firm_slug_by_name.get(clean(name))

    q = essay_raw["allCompanyQuadrantScatter"]
    mos = essay_raw["marginOfSafetyCompanyScatter"]
    essay = {
        "published": "2026-03-18",  # date printed on the essay page
        "thresholds": {"d": num(essay_raw["durThreshold"]), "o": num(essay_raw["oppThreshold"])},
        "quadrants": {
            "n": q["totalCompanies"],
            "quad": [q["counts"]["stars"], q["counts"]["fortresses"], q["counts"]["hailMarys"], q["counts"]["cooked"]],
            "cells": [[num(d["durability"]), num(d["opportunity"]), d["count"], ESSAY_KIND[d["kind"]]] for d in q["dots"]],
        },
        # one point per company: margin of safety (D minus O) against the average 6 month return of its public comps
        "mosCompany": {
            "regression": mos["regression"],
            "points": [[num(d["x"]), num(d["compReturn"]), vertical_at.get(d.get("vertical"), -1)] for d in mos["dots"]],
        },
        "mosFirm": {
            "stats": essay_raw["marginOfSafetyVsCompReturns"]["stats"],
            "cols": ["slug", "name", "gap", "compReturn6m", "n", "avgScore", "avgD", "avgO"],
            "points": [[fslug(p["name"]), clean(p["name"]), p["gap"], p["compReturn6m"], p["companyCount"], p["avgAi"], p["avgDur"], p["avgOpp"]] for p in essay_raw["marginOfSafetyVsCompReturns"]["points"]],
        },
        "predictors": [[clean(r["label"]), r["r"], r["r2"]] for r in essay_raw["predictorCorrelationComparison"]["rows"]],
        "mosByVertical": {
            "cols": ["slug", "name", "n", "gap", "avgD", "avgO"],
            "rows": [[vertical_slug.get(r["vertical"]), r["vertical"], r["count"], r["gap"], r["avgDur"], r["avgOpp"]] for r in essay_raw["marginOfSafetyByVertical"]["rows"]],
        },
        "firmSplit": {
            "cols": ["slug", "name", "n", "star", "fortress", "hailMary", "cooked"],
            "rows": [[fslug(b["name"]), clean(b["name"]), b["total"], b["stars"], b["fortresses"], b["hailMarys"], b["cooked"]] for b in essay_raw["firmSoftwareSplit"]["bars"]],
        },
        "sleeves": [
            {"slug": fslug(f["firm"]), "name": clean(f["firm"]), "avg": f["agg"],
             "cols": ["name", "vertical", "kind", "margin", "d", "o"],
             "dots": [[clean(d["name"]), vertical_at.get(d.get("vert"), -1), d["cat"], num(d["margin"]), num(d["dur"]), num(d["opp"])] for d in f["dots"]]}
            for f in essay_raw["diversifiedFirmSleeves"]["firms"]
        ],
        "alpha": {
            "cols": ["slug", "name", "total", "sectorBeta", "alpha", "n"],
            "rows": [[fslug(b["name"]), clean(b["name"]), b["totalMoS"], b["sectorBeta"], b["alpha"], b["companyCount"]] for b in essay_raw["winsAboveReplacement"]["bars"]],
        },
        # cumulative return of public comps, grouped into fifths by the opportunity score of the companies they match
        "timeline": {
            "labels": ["Q1, lowest opportunity", "Q2", "Q3", "Q4", "Q5, highest opportunity"],
            "dates": [t["date"] for t in timeline],
            "series": [[num(t[k]) for t in timeline] for k in [k for k in timeline[0] if k != "date"]],
        },
        "verticals": vertical_names,  # index for the vertical numbers above
    }

    sizes = {
        "companies.json": dump("companies.json", companies),
        "firms.json": dump("firms.json", firms),
        "verticals.json": dump("verticals.json", verticals),
        "public-comps.json": dump("public-comps.json", public_comps),
        "essay.json": dump("essay.json", essay),
        "stats.json": dump("stats.json", stats),
    }

    # ---- the two files the original lookup flow reads, same shape as scripts/build-data.py wrote
    full = [r for r in old_rows if None not in (r[3], r[4], r[5])]
    short = [r[1] for r in full if len(r[1].encode("utf-16-le")) // 2 <= 22]
    landing = {"n": len(full), "names": [short[i * len(short) // 8] for i in range(8)]}
    sizes["../companies.json"] = dump("companies.json", old_rows, OLD)
    sizes["../landing.json"] = dump("landing.json", landing, OLD)

    # ---- checks
    print()
    for name, size in sizes.items():
        print(f"wrote src/data/site/{name:20s} {size:>9,d} bytes")
    got = {"companies": stats["companies"], "scored": stats["scored"], "firms": stats["firms"], "verticals": stats["verticals"], "medD": med_d, "medO": med_o}
    problems = [f"{k}: expected {EXPECT[k]}, got {got[k]}" for k in EXPECT if got[k] != EXPECT[k]]
    if sum(stats["quad"]) != stats["scored"]:
        problems.append("quadrant counts do not add up to the scored total")
    if sum(stats["hist"]["score"]) != stats["scored"] or sum(stats["hist"]["tenths"]) != stats["scored"]:
        problems.append("score histogram does not add up to the scored total")
    if len({r[0] for r in rows}) != len(rows):
        problems.append("duplicate company slugs")
    if stats["links"] != sum(f["n"] for f in firms):
        problems.append("firm company counts do not add up to the firm links")
    if sum(v["n"] for v in verticals) + sum(1 for c in summary if not c.get("vertical")) != len(summary):
        problems.append("vertical counts do not add up")
    if any(None in (p[0],) for p in essay["mosFirm"]["points"]) or any(r[0] is None for r in essay["alpha"]["rows"]):
        problems.append("an essay firm name has no matching firm slug")
    for name in list(sizes):
        folder = OLD if name.startswith("../") else OUT
        text = open(os.path.join(folder, name.replace("../", "")), encoding="utf-8").read()
        if re.search("[\u2012-\u2015]", text):
            problems.append(f"{name} still holds an en or em dash")
    print()
    print(f"check: {got['companies']:,} companies, {got['scored']:,} scored, {got['firms']} firms, {got['verticals']} verticals, {stats['industries']} industries")
    print(f"check: median durability {med_d}, median opportunity {med_o}, mean score {stats['meanScore']} (published {published.get('avg_score')}), median score {stats['medScore']}")
    print(f"check: quadrants {dict(zip(QUADS, stats['quad']))}, {stats['links']:,} firm links, {stats['multiFirm']} co-sponsored")
    print(f"check: public comps {stats['comps']}, largest gap between derived and published firm mean {firm_mean_drift:.2f}")
    if problems:
        print("\nFAILED")
        for p in problems:
            print("  " + p)
        sys.exit(1)
    print("\nOK")


def fetch_subscores():
    """Reads the 161 per-firm payloads and returns {company slug: [nine ratings]}. Numbers only.

    Each payload goes from curl straight into memory and is dropped after its ratings are read, so none of
    Ciridae's prose reaches the disk. A company held by several firms appears in several payloads: the ratings
    must agree. A company with any of the nine ratings missing is left out.
    """
    firms = [f["slug"] for f in load("generated/firms-index.json")["firms"]]
    out, conflicts, partial = {}, [], set()
    for i, slug in enumerate(firms):
        url = BASE + "firms/" + urllib.parse.quote(slug, safe="") + ".json"
        started = time.time()
        got = subprocess.run(["curl", "-sL", "--compressed", "--fail", "-A", "Mozilla/5.0", url], capture_output=True)
        if got.returncode != 0:
            sys.exit(f"fetch failed ({got.returncode}): firms/{slug}.json")
        for c in json.loads(got.stdout)["companies"]:
            key = urllib.parse.quote(c["slug"], safe="")
            subs = c.get("rescore_sub_scores") or {}
            ratings = [(subs.get(k) or {}).get("rating") for k in SUB_KEYS]
            if any(not isinstance(r, (int, float)) or isinstance(r, bool) for r in ratings):
                if any(r is not None for r in ratings):
                    partial.add(key)
                continue
            ratings = [num(r) for r in ratings]
            if key in out and out[key] != ratings:
                conflicts.append(key)
            out[key] = ratings
        del got
        print(f"read firms/{slug}.json ({i + 1}/{len(firms)}), {len(out):,} companies with ratings", flush=True)
        time.sleep(max(0.0, 0.4 - (time.time() - started)))  # stays under 3 requests a second
    if conflicts:
        sys.exit(f"sub-score ratings disagree between firm payloads for: {sorted(set(conflicts))[:10]}")
    os.makedirs(RAW, exist_ok=True)
    with open(SUB_CACHE, "w", encoding="utf-8") as f:
        json.dump({"fetched": datetime.date.today().isoformat(), "partial": sorted(partial), "ratings": out}, f, separators=(",", ":"))
    return out


def build_subscores(refresh=False):
    """Writes src/data/site/subscores.json and checks the ratings against the published scores.

    Published durability is the mean of the five D ratings times 10 and opportunity is the mean of the four O
    ratings times 10. The match rate is printed, and a company whose ratings do not reproduce its scores is
    still written (the page shows the published score as the headline either way).
    """
    if refresh or not os.path.exists(SUB_CACHE):
        ratings = fetch_subscores()
        cache = json.load(open(SUB_CACHE, encoding="utf-8"))
    else:
        cache = json.load(open(SUB_CACHE, encoding="utf-8"))
        ratings = cache["ratings"]
    summary = load("generated/companies-summary.json")["companies"]
    known = {urllib.parse.quote(c["slug"], safe=""): c for c in summary}
    scored = {k: c for k, c in known.items() if c.get("ciridae_ai_score") is not None}
    whole = all(isinstance(r, int) and 0 <= r <= 10 for rs in ratings.values() for r in rs)
    if not whole:
        sys.exit("a sub-score rating is not a whole number from 0 to 10: the compact encoding needs a rethink")
    rows, match_d, match_o, both, off = {}, 0, 0, 0, []
    for key in sorted(ratings):
        if key not in known:
            continue
        rs = ratings[key]
        rows[key] = "".join("0123456789a"[r] for r in rs)  # one character per rating (a is 10), D1..D5 then O1..O4
        c = scored.get(key)
        if not c:
            continue
        ok_d = abs(sum(rs[:5]) / 5 * 10 - c["durability_score"]) < 1e-6
        ok_o = abs(sum(rs[5:]) / 4 * 10 - c["opportunity_score"]) < 1e-6
        match_d += ok_d
        match_o += ok_o
        both += ok_d and ok_o
        if not (ok_d and ok_o):
            off.append(key)
    data = {"fetched": cache.get("fetched"), "cols": ["D1", "D2", "D3", "D4", "D5", "O1", "O2", "O3", "O4"], "encoding": "one character per rating, 0 to 9 then a for 10", "rows": rows}
    size = dump("subscores.json", data)
    have = sum(1 for k in scored if k in rows)
    print(f"wrote src/data/site/subscores.json   {size:>9,d} bytes")
    print(f"check: sub-scores for {len(rows):,} companies, {have:,} of {len(scored):,} scored companies covered, {len(scored) - have} scored without ratings, {len(rows) - have} unscored with ratings, {len(cache.get('partial', []))} left out as incomplete")
    if have:
        print(f"check: ratings reproduce published durability for {match_d:,} of {have:,} ({match_d / have:.2%}), opportunity for {match_o:,} ({match_o / have:.2%}), both for {both:,} ({both / have:.2%})")
    if off:
        print(f"check: first companies whose ratings do not reproduce the published scores: {off[:8]}")
    return {"rows": len(rows), "covered": have, "scored": len(scored), "both": both}


if __name__ == "__main__":
    if "--subscores-only" in sys.argv:
        build_subscores("--refresh-subscores" in sys.argv)
        sys.exit(0)
    if "--offline" not in sys.argv:
        fetch()
    build()
    if "--offline" in sys.argv and not os.path.exists(SUB_CACHE):
        print("\nsub-scores skipped: no cache on disk, run without --offline or with --subscores-only")
    else:
        build_subscores("--refresh-subscores" in sys.argv and "--offline" not in sys.argv)

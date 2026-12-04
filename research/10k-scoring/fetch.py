"""Pilot: fetch the latest 10-K (business + risk factor text) and reported financials for a set of public companies.
Source: SEC EDGAR (submissions, filing archives, XBRL company facts). Writes data/<TICKER>.json and text/<TICKER>.txt."""
import json, re, sys, time, html, subprocess, datetime, os

UA = {"User-Agent": "ciridae-concept-research admin@example.com", "Accept-Encoding": "identity"}
COMPANIES = {  # ticker: vertical
    "ROL": "Field services", "CTAS": "Field services", "ABM": "Field services",
    "FAST": "Industrial distribution", "GWW": "Industrial distribution", "WSO": "Industrial distribution", "DXPE": "Industrial distribution",
    "EME": "Construction", "FIX": "Construction", "STRL": "Construction", "LMB": "Construction", "IESC": "Construction",
}

def get(url, binary=False):
    # curl uses the system certificate store (this Python build ships without one)
    for attempt in range(3):
        p = subprocess.run(["curl", "-sS", "--fail", "-m", "90", "-A", UA["User-Agent"], url], capture_output=True)
        time.sleep(0.25)
        if p.returncode == 0: return p.stdout if binary else p.stdout.decode("utf-8", "replace")
        time.sleep(1.5)
    raise RuntimeError(f"fetch failed: {url}: {p.stderr.decode()[:200]}")

def to_text(doc):
    doc = re.sub(r"(?is)<(script|style|ix:header).*?</\1>", " ", doc)
    doc = re.sub(r"(?i)<(br|/p|/div|/tr|/h\d|/li)[^>]*>", "\n", doc)
    doc = html.unescape(re.sub(r"<[^>]+>", " ", doc)).replace("\xa0", " ")
    doc = re.sub(r"[ \t]+", " ", doc)
    return re.sub(r"\n\s*\n+", "\n", doc)

def section(text, start_pat, end_pats, min_len=4000):
    """The real section, not the table of contents: the LAST start heading that is followed, at least min_len
    characters later, by an end heading. (The contents page lists the same headings a few lines apart.)"""
    best = ""
    for m in re.finditer(start_pat, text, re.I):
        ends = [e.start() for p in end_pats for e in re.finditer(p, text[m.end():m.end() + 400000], re.I)]
        if ends and min(ends) > min_len:
            best = text[m.start(): m.end() + min(ends)]
    return best

FLOW = {
    "revenue": ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet", "RevenueFromContractWithCustomerIncludingAssessedTax"],
    "operating_income": ["OperatingIncomeLoss"],
    "da": ["DepreciationDepletionAndAmortization", "DepreciationAndAmortization", "DepreciationAmortizationAndAccretionNet"],
    "gross_profit": ["GrossProfit"],
    "sga": ["SellingGeneralAndAdministrativeExpense"],
    "net_income": ["NetIncomeLoss"],
}
STOCK = {"receivables": ["AccountsReceivableNetCurrent", "ReceivablesNetCurrent"]}

def latest(facts, tags, flow=True):
    """Raw pull for data/<TICKER>.json only. The financials shown in the app come from financials.py, which
    keeps every figure in the same fiscal year as revenue; this one can mix years."""
    best = None
    for tag in tags:
        for u in facts.get("us-gaap", {}).get(tag, {}).get("units", {}).get("USD", []):
            if u.get("form") != "10-K": continue
            if flow:
                if "start" not in u: continue
                days = (datetime.date.fromisoformat(u["end"]) - datetime.date.fromisoformat(u["start"])).days
                if not 340 <= days <= 380: continue
            if best is None or u["end"] > best["end"] or (u["end"] == best["end"] and u.get("filed", "") > best.get("filed", "")):
                best = {"value": u["val"], "end": u["end"], "tag": tag, "filed": u.get("filed")}
    return best

tick = json.loads(get("https://www.sec.gov/files/company_tickers.json"))
cik_of = {v["ticker"]: (v["cik_str"], v["title"]) for v in tick.values()}

for t, vertical in COMPANIES.items():
    try:
        cik, title = cik_of[t]; cik10 = f"{cik:010d}"
        sub = json.loads(get(f"https://data.sec.gov/submissions/CIK{cik10}.json"))
        r = sub["filings"]["recent"]
        i = next(k for k, f in enumerate(r["form"]) if f == "10-K")
        acc, doc, fdate, period = r["accessionNumber"][i], r["primaryDocument"][i], r["filingDate"][i], r["reportDate"][i]
        url = f"https://www.sec.gov/Archives/edgar/data/{cik}/{acc.replace('-', '')}/{doc}"
        text = to_text(get(url))
        # headings only: the item label must be a line of its own, so cross-references in running text do not cut a section short
        H1A = r"\n\s*item\s*1\.?\s*a\s*[\.\:\-]?\s*risk\s+factors\s*\.?\s*\n"
        business = section(text, r"\n\s*item\s*1\s*[\.\:\-]?\s*business\s*\.?\s*\n", [H1A])
        risks = section(text, H1A, [r"\n\s*item\s*1\.?\s*b\b", r"\n\s*item\s*1\.?\s*c\b", r"\n\s*item\s*2\s*[\.\:\-]?\s*properties"])
        emp = None
        EMP = r"([\d]{1,3}(?:,\d{3})+|\d{3,6})\s+(?:[A-Za-z-]+\s+){0,3}?(?:employees|team members|teammates|employee-partners|associates|co-workers)"
        for src in (business, text):
            for m in re.finditer(EMP, src, re.I):
                n = int(m.group(1).replace(",", ""))
                if n >= 300 and not 1990 <= n <= 2035:
                    emp = {"value": n, "context": src[max(0, m.start() - 140): m.end() + 80].replace("\n", " ").strip()}; break
            if emp: break
        facts = json.loads(get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik10}.json")).get("facts", {})
        fin = {k: latest(facts, tags) for k, tags in FLOW.items()}
        fin.update({k: latest(facts, tags, flow=False) for k, tags in STOCK.items()})
        out = {"ticker": t, "name": sub.get("name", title), "vertical": vertical, "cik": cik, "sic": sub.get("sicDescription"),
               "filing": {"form": "10-K", "filed": fdate, "period": period, "url": url}, "employees": emp, "financials": fin,
               "chars": {"business": len(business), "risks": len(risks)}}
        json.dump(out, open(f"data/{t}.json", "w"), indent=1)
        # scoring excerpt: all of the business section (capped) and the first part of risk factors
        open(f"text/{t}.txt", "w").write(f"{out['name']} ({t}) - Form 10-K for period {period}, filed {fdate}\n{url}\n\n=== ITEM 1. BUSINESS ===\n{business[:60000]}\n\n=== ITEM 1A. RISK FACTORS (first part) ===\n{risks[:30000]}\n")
        rev = fin["revenue"]["value"] / 1e9 if fin["revenue"] else None
        print(f"{t:5} {out['name'][:32]:32} period {period} biz {len(business):6} risk {len(risks):6} emp {emp['value'] if emp else None} rev {rev and round(rev, 2)}B opinc {fin['operating_income'] and round(fin['operating_income']['value'] / 1e6)}M da {fin['da'] and round(fin['da']['value'] / 1e6)}M")
    except Exception as e:
        print(t, "FAILED", repr(e)[:200])

"""Reported financials for the public companies, all from the same fiscal year as revenue.

Every flow figure (revenue, operating income, D&A, gross profit, SG&A) must cover the same twelve months as
revenue, and receivables must be the balance at that year end. A tag the company stopped using years ago is
never borrowed to fill a gap: the field is left empty instead.

D&A: companies split it differently. Some tag one combined figure that leaves out amortization of acquired
intangibles; others tag depreciation and amortization separately. Take the largest available reading for the
year (a combined tag, or depreciation plus intangible amortization), since each tag can only leave things out.

Usage: python3 financials.py  -> rewrites the `financials` block of public.json and data/<TICKER>.json in place.
Source: SEC XBRL company facts, fetched with curl (this Python build has no CA bundle)."""
import json, subprocess, time, datetime, sys, os

UA = "ciridae-concept-research admin@example.com"
HERE = os.path.dirname(os.path.abspath(__file__))

REVENUE = ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet", "RevenueFromContractWithCustomerIncludingAssessedTax"]
FLOW = {
    "operating_income": ["OperatingIncomeLoss"],
    "gross_profit": ["GrossProfit"],
    "sga": ["SellingGeneralAndAdministrativeExpense"],
}
DA_COMBINED = ["DepreciationDepletionAndAmortization", "DepreciationAndAmortization", "DepreciationAmortizationAndAccretionNet"]
DA_DEPRECIATION = ["Depreciation", "DepreciationNonproduction"]
DA_AMORTIZATION = ["AmortizationOfIntangibleAssets"]
RECEIVABLES = ["AccountsReceivableNetCurrent", "AccountsReceivableExcludingAccruedInterestAfterAllowanceForCreditLossCurrent",
               "AccountsAndOtherReceivablesNetCurrent", "ReceivablesNetCurrent", "AccountsReceivableBilledForLongTermContractsOrPrograms",
               "BilledContractReceivables", "ReceivablesLongTermContractsOrPrograms"]


def get(url):
    for _ in range(3):
        p = subprocess.run(["curl", "-sS", "--fail", "-m", "90", "-A", UA, url], capture_output=True)
        time.sleep(0.25)
        if p.returncode == 0:
            return p.stdout.decode("utf-8", "replace")
        time.sleep(1.5)
    raise RuntimeError(f"fetch failed: {url}: {p.stderr.decode()[:200]}")


def _rows(facts, tag):
    return [u for u in facts.get("us-gaap", {}).get(tag, {}).get("units", {}).get("USD", []) if u.get("form") == "10-K"]


def _annual(u):
    if "start" not in u:
        return False
    days = (datetime.date.fromisoformat(u["end"]) - datetime.date.fromisoformat(u["start"])).days
    return 340 <= days <= 380


def latest_revenue(facts):
    best = None
    for tag in REVENUE:
        for u in _rows(facts, tag):
            if _annual(u) and (best is None or (u["end"], u.get("filed", "")) > (best["end"], best["filed"])):
                best = {"value": u["val"], "end": u["end"], "tag": tag, "filed": u.get("filed", "")}
    return best


def flow_at(facts, tags, end):
    """The figure for the twelve months ending `end`, from the latest filing that reports it."""
    best = None
    for tag in tags:
        for u in _rows(facts, tag):
            if u["end"] == end and _annual(u) and (best is None or u.get("filed", "") > best["filed"]):
                best = {"value": u["val"], "tag": tag, "filed": u.get("filed", "")}
    return best


def stock_at(facts, tags, end):
    best = None
    for tag in tags:
        for u in _rows(facts, tag):
            if u["end"] == end and "start" not in u and (best is None or u.get("filed", "") > best["filed"]):
                best = {"value": u["val"], "tag": tag, "filed": u.get("filed", "")}
    return best


def da_at(facts, end):
    readings = []
    combined = flow_at(facts, DA_COMBINED, end)
    if combined:
        readings.append((combined["value"], combined["tag"]))
    dep, amo = flow_at(facts, DA_DEPRECIATION, end), flow_at(facts, DA_AMORTIZATION, end)
    if dep and amo:
        readings.append((dep["value"] + amo["value"], f"{dep['tag']} + {amo['tag']}"))
    elif dep:
        readings.append((dep["value"], dep["tag"]))
    return max(readings) if readings else None


def financials(cik, employees):
    facts = json.loads(get(f"https://data.sec.gov/api/xbrl/companyfacts/CIK{cik:010d}.json")).get("facts", {})
    rev = latest_revenue(facts)
    end, revenue = rev["end"], rev["value"]
    f = {k: flow_at(facts, tags, end) for k, tags in FLOW.items()}
    da = da_at(facts, end)
    ar = stock_at(facts, RECEIVABLES, end)
    oi = f["operating_income"]["value"] if f["operating_income"] else None
    r4 = lambda x: round(x, 4)
    out = {
        "fiscal_year_end": end,
        "revenue": revenue,
        "operating_income": oi,
        "operating_margin": r4(oi / revenue) if oi is not None else None,
        "depreciation_amortization": da[0] if da else None,
        "ebitda_approx": oi + da[0] if oi is not None and da else None,
        "ebitda_margin_approx": r4((oi + da[0]) / revenue) if oi is not None and da else None,
        "gross_margin": r4(f["gross_profit"]["value"] / revenue) if f["gross_profit"] else None,
        "sga_share": r4(f["sga"]["value"] / revenue) if f["sga"] else None,
        "receivable_days": round(ar["value"] / revenue * 365, 1) if ar else None,
        "employees": employees,
        "revenue_per_employee": round(revenue / employees) if employees else None,
        "tags": {"revenue": rev["tag"], "da": da[1] if da else None, "receivables": ar["tag"] if ar else None},
    }
    return out


def main():
    path = os.path.join(HERE, "public.json")
    pub = json.load(open(path))
    for c in pub["companies"]:
        t = c["ticker"]
        raw = json.load(open(os.path.join(HERE, "data", f"{t}.json")))
        old = c["financials"]
        new = financials(raw["cik"], old.get("employees"))
        new["employees_source"] = old.get("employees_source")
        changed = {k: (old.get(k), new[k]) for k in new if k not in ("tags", "employees_source") and old.get(k) != new[k]}
        print(t, new["fiscal_year_end"], new["tags"], changed or "unchanged")
        c["financials"] = new
    json.dump(pub, open(path, "w"), indent=1)


if __name__ == "__main__":
    main()

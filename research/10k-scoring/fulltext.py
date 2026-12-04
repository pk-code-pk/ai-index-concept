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


# Full text for scoring: all of Item 1 (business), all of Item 1A (risk factors) and all of Item 7 (management's
# discussion). No cut-offs. Writes text_full/<TICKER>.txt only; data/ and public.json are not touched.
os.makedirs("text_full", exist_ok=True)
for t in COMPANIES:
    try:
        d = json.load(open(f"data/{t}.json"))
        f = d["filing"]
        text = to_text(get(f["url"]))
        H1A = r"\n\s*item\s*1\.?\s*a\s*[\.\:\-]?\s*risk\s+factors\s*\.?\s*\n"
        H7 = r"\n\s*item\s*7\s*[\.\:\-]?\s*management.s\s+discussion[^\n]*\n"
        business = section(text, r"\n\s*item\s*1\s*[\.\:\-]?\s*business\s*\.?\s*\n", [H1A])
        risks = section(text, H1A, [r"\n\s*item\s*1\.?\s*b\b", r"\n\s*item\s*1\.?\s*c\b", r"\n\s*item\s*2\s*[\.\:\-]?\s*properties"])
        mda = section(text, H7, [r"\n\s*item\s*7\s*\.?\s*a\b", r"\n\s*item\s*8\s*[\.\:\-]?\s*financial\s+statements"])
        open(f"text_full/{t}.txt", "w").write(f"{d['name']} ({t}) - Form 10-K for period {f['period']}, filed {f['filed']}\n{f['url']}\n\n=== ITEM 1. BUSINESS (complete) ===\n{business}\n\n=== ITEM 1A. RISK FACTORS (complete) ===\n{risks}\n\n=== ITEM 7. MANAGEMENT'S DISCUSSION AND ANALYSIS (complete) ===\n{mda}\n")
        print(f"{t:5} biz {len(business):6} risk {len(risks):6} mda {len(mda):6} total {len(business)+len(risks)+len(mda):7}")
    except Exception as e:
        print(t, "FAILED", repr(e)[:200])

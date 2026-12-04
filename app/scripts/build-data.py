"""Parse the saved ai-transformation.fyi companies table into src/data/companies.json (and landing.json).
Rows: [slug, name, firm, durability, opportunity, aiScore]; unscored rows carry nulls."""
import html, json, os, re, statistics as st

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "..", "transform", "build", "src", "page_companies.html")
OUT = os.path.join(HERE, "..", "src", "data")

page = open(SRC, encoding="utf-8").read()
pat = re.compile(r'<tr><td><a href="/companies/([^"]*)">([^<]*)</a></td><td>([^<]*)</td><td>([^<]*)</td><td>([^<]*)</td><td>([^<]*)</td></tr>')
rows = []
for slug, name, firm, d, o, a in pat.findall(page):
    # the app shows no en or em dashes, so the few names that carry one get a hyphen
    name, firm = (re.sub("[\u2013\u2014]", "-", v) for v in (name, firm))
    num = lambda v: float(v) if re.fullmatch(r"[\d.]+", v) else None
    rows.append([slug, html.unescape(name).strip(), html.unescape(firm).strip(), num(d), num(o), num(a)])
scored = [r for r in rows if r[5] is not None]
json.dump(rows, open(os.path.join(OUT, "companies.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
logo = json.load(open(os.path.join(HERE, "..", "..", "logo.json")))
json.dump({k: v["d"] for k, v in logo.items()}, open(os.path.join(OUT, "logo.json"), "w"), separators=(",", ":"))
# src/data/landing.json: the little the landing page needs, so it never pulls the full index. Same picks as
# the old in-browser code: scored count, and 8 short names spread across the table (JS string length).
full = [r for r in rows if None not in (r[3], r[4], r[5])]
short = [r[1] for r in full if len(r[1].encode("utf-16-le")) // 2 <= 22]
landing = {"n": len(full), "names": [short[i * len(short) // 8] for i in range(8)]}
json.dump(landing, open(os.path.join(OUT, "landing.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
# src/data/public.json (public companies scored from their 10-Ks) is maintained separately and dropped in
# as a whole file. This script never writes it.
print("rows", len(rows), "scored", len(scored), "median D", st.median(r[3] for r in scored), "median O", st.median(r[4] for r in scored))

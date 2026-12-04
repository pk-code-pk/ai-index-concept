"""Fetch Ciridae's own published sub-scores and rationales for comparable private companies (calibration examples)."""
import re, html, json, subprocess, time
h = open('../transform/build/src/page_companies.html').read()
rows = re.findall(r'<tr><td><a href="/companies/([^"]*)">([^<]*)</a></td><td>([^<]*)</td><td>([\d.]+)</td><td>([\d.]+)</td><td>([\d.]+)</td></tr>', h)
want = {'Field services': ['Service Logic', 'The Wrench Group', 'Pye-Barker Fire & Safety', 'PestCo Holdings', 'Yellowstone Landscape', 'ATI Restoration', 'TK Elevator', 'Summit Fire & Security', 'Rumble Pest Solutions'],
        'Industrial distribution': ['Shearer Supply', 'Distribution International', 'Painters Supply & Equipment', 'Outdoor Living Supply', 'Supply Logic', 'Autodistribution', 'Century Distribution Systems', 'mSupply'],
        'Construction': ['FirstCall Mechanical', 'Andersen Commercial Plumbing', 'Cross Country Infrastructure Services', 'Latite Roofing and Sheet Metal', 'Koole Contractors', 'Electro-Mechanical', 'Prodigy Commercial HVAC', 'Apple Roofing']}
by = {html.unescape(n): (sl, f, d, o, s) for sl, n, f, d, o, s in rows}
LABELS = ['Market Substitutability', 'Profit Pool Migration', 'Barrier to Entry', 'Disintermediation Exposure', 'Switching Costs', 'AI Applicability', 'Improvement Magnitude', 'Transformation Upside', 'Domain Intelligence Amplification']
out = []
for vert, names in want.items():
    for n in names:
        if n not in by: print('missing', n, flush=True); continue
        p = subprocess.run(['curl', '-sS', '--fail', '-m', '40', '-A', 'Mozilla/5.0 (Macintosh) ciridae-concept-research', f'https://ai-transformation.fyi/companies/{by[n][0]}'], capture_output=True); time.sleep(0.6)
        if p.returncode: print('fail', n, flush=True); continue
        t = re.sub(r'(?is)<(script|style).*?</\1>', ' ', p.stdout.decode('utf-8', 'replace')); t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t)))
        seg = t[t.find('Factor Value'):][:900]; sc = {}
        for k, l in zip(['D1', 'D2', 'D3', 'D4', 'D5', 'O1', 'O2', 'O3', 'O4'], LABELS):
            m = re.search(re.escape(l) + r'\s+(\d+(?:\.\d)?)', seg); sc[k] = float(m.group(1)) if m else None
        def grab(a, b):
            i = t.find(a); j = t.find(b, i + len(a)) if i >= 0 else -1
            return t[i + len(a):j].strip() if i >= 0 and j > i else None
        out.append({'name': n, 'vertical': vert, 'firm': html.unescape(by[n][1]), 'durability': float(by[n][2]), 'opportunity': float(by[n][3]), 'score': float(by[n][4]), 'subscores': sc,
                    'overview': grab('Overview', 'Executive Summary'), 'durability_rationale': grab('Durability Rationale', 'Opportunity Rationale'),
                    'opportunity_rationale': (t[t.find('Opportunity Rationale') + 21:][:1500].strip() if 'Opportunity Rationale' in t else None)})
        json.dump(out, open('calibration/ciridae_examples.json', 'w'), indent=1)
        print(vert[:10], n[:30], sc, flush=True)
print('done', len(out), flush=True)

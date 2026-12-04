"""Compose transform/index.html from the hero (read-only) and tpl.html. Re-run to re-sync the hero."""
import re, statistics as st, os

HERE = os.path.dirname(os.path.abspath(__file__))
HERO = "~/ciridae-hero/index.html"
OUT = "~/ciridae-hero/transform/index.html"

hero = open(HERO, encoding="utf-8").read()
tpl = open(os.path.join(HERE, "tpl.html"), encoding="utf-8").read()

css = re.search(r"<style>\n?(.*?)\n?</style>", hero, re.S).group(1)
nav = re.search(r"<nav.*?</nav>", hero, re.S).group(0)
main = re.search(r'<main class="hero">.*?</main>', hero, re.S).group(0)
# the hero has two module scripts (light pillar, 3D logo); keep them as separate modules
script = '\n</script>\n<script type="module">\n'.join(re.findall(r'<script type="module">\n?(.*?)\n?</script>', hero, re.S))
assert script

nav, n1 = re.subn(r'<div class="links">.*?</div>', '''<div class="links">
    <a href="#assess">Assessment</a><a href="#impact">Impact</a><a href="#approach">Approach</a>
    <a href="https://ciridae.com/contact" target="_blank" rel="noopener" class="solid">Talk to Ciridae</a>
  </div>''', nav, flags=re.S)
nav = nav.replace('<a class="brand" href="#">', '<a class="brand" href="#top">')
main, n2 = re.subn(r'<section class="left">.*?</section>', '''<section class="left">
    <h1 class="reveal" data-d="1">Find your AI<br>transformation<br>score.</h1>
    <p class="sub reveal" data-d="2">Nine questions on the framework Ciridae uses to score private equity portfolio companies. Then see what closing the gap could be worth.</p>
    <div class="ctas reveal" data-d="3">
      <a href="#assess" class="solid">Start the assessment</a>
      <a href="#impact">Estimate the impact</a>
    </div>
  </section>''', main, flags=re.S)
main = main.replace(' title="Click to replay"', "")
assert n1 == 1 and n2 == 1, (n1, n2)

# index reference data from the fetched /companies table
h = open(os.path.join(HERE, "src", "page_companies.html"), encoding="utf-8").read()
rows = re.findall(r'<tr><td><a href="/companies/[^"]*">[^<]*</a></td><td>[^<]*</td><td>([\d.]+)</td><td>([\d.]+)</td><td>([\d.]+)</td></tr>', h)
D = [float(r[0]) for r in rows]; O = [float(r[1]) for r in rows]; A = [float(r[2]) for r in rows]
hist = [0] * 101
for a in A: hist[min(100, int(a))] += 1

rep = {
    "{{HERO_CSS}}": css, "{{NAV}}": nav, "{{HERO}}": main, "{{HERO_SCRIPT}}": script,
    "{{MED_D}}": f"{st.median(D):g}", "{{MED_O}}": f"{st.median(O):g}",
    "{{N}}": f"{len(rows):,}", "{{N_RAW}}": str(len(rows)), "{{HIST}}": str(hist).replace(" ", ""),
    "{{DATE}}": "December 2, 2026",
}
for k, v in rep.items(): tpl = tpl.replace(k, v)
assert "{{" not in tpl
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w", encoding="utf-8").write(tpl)
print("wrote", OUT, len(tpl), "bytes; rows", len(rows), "medD", st.median(D), "medO", st.median(O))
for bad in ["—", "–", "monospace"]: print(repr(bad), tpl.count(bad))

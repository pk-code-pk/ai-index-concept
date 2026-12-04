const { chromium } = require("~/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core");
const path = require("path");
const DIR = __dirname;
const PAGE = "file://~/ciridae-hero/transform/index.html";
const EXE = process.env.HOME + "/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const fails = [];
  for (const [name, vw, vh, picks] of [["desktop", 1440, 900, [4, 3, 3, 3, 2, 2, 2, 2, 2]], ["phone", 390, 844, [1, 1, 0, 1, 0, 4, 4, 3, 3]]]) {
    const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: name === "phone" ? 2 : 1 });
    const page = await ctx.newPage();
    const errs = [], reqs = [];
    page.on("console", m => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + m.text()); });
    page.on("pageerror", e => errs.push("pageerror: " + e.message));
    page.on("request", r => { if (!r.url().startsWith("file:")) reqs.push(r.url()); });
    await page.goto(PAGE); await page.waitForTimeout(3200);
    const hs = () => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    let s = await hs(); if (s.sw > s.cw) fails.push(`${name}: horizontal scroll before quiz ${JSON.stringify(s)}`);
    await page.screenshot({ path: path.join(DIR, `${name}-1-hero.png`) });
    if (!(await page.evaluate(() => document.getElementById("score").hidden))) fails.push(`${name}: score visible before quiz`);

    // estimator: change inputs, outputs must change
    const outs = () => page.evaluate(() => ["oEbitda", "oMargin", "oRev", "oCap", "oCash", "oEv", "oFte", "oRpe"].map(i => document.getElementById(i).textContent));
    const before = await outs();
    await page.fill("#iRev", "300"); await page.fill("#iHead", "1200"); await page.fill("#aDso", "9"); await page.fill("#aMult", "8");
    const after = await outs();
    const same = before.map((b, i) => b === after[i] ? i : -1).filter(i => i >= 0);
    console.log(name, "estimator before", before.join(" | ")); console.log(name, "estimator after ", after.join(" | "));
    if (same.length > 2) fails.push(`${name}: estimator outputs unchanged at ${same}`);
    await page.fill("#iRev", ""); await page.fill("#iHead", "-5");
    console.log(name, "estimator empty ", (await outs()).join(" | "));
    await page.fill("#iRev", "150"); await page.fill("#iHead", "600"); await page.fill("#aDso", "5"); await page.fill("#aMult", "10");

    // quiz: click through, including one Back
    await page.locator("#assess").scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(DIR, `${name}-2-assess.png`) });
    for (let i = 0; i < picks.length; i++) {
      await page.locator(`#qOpts li:nth-child(${picks[i] + 1}) button`).click();
      await page.waitForTimeout(320);
      if (i === 2) { await page.click("#qBack"); await page.waitForTimeout(80); await page.locator(`#qOpts li:nth-child(${picks[i] + 1}) button`).click(); await page.waitForTimeout(320); }
    }
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => ({ hidden: document.getElementById("score").hidden, score: sScore.textContent, quad: sQuad.textContent, D: sD.textContent, O: sO.textContent, M: sM.textContent, P: sP.textContent, app: aApp.value, imp: aImp.value, hint: aAppHint.textContent }));
    console.log(name, "score", JSON.stringify(r));
    const V = [1.5, 3.5, 5.5, 7.5, 9.5], D = picks.slice(0, 5).reduce((a, p) => a + V[p], 0) * 2, O = picks.slice(5).reduce((a, p) => a + V[p], 0) * 2.5;
    const exp = Math.sqrt(D * O).toFixed(1);
    if (r.hidden || r.score !== exp) fails.push(`${name}: score ${r.score} expected ${exp}`);
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(DIR, `${name}-3-score.png`) });
    await page.locator("#impact").scrollIntoViewIfNeeded(); await page.evaluate(() => document.getElementById("impact").scrollIntoView()); await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(DIR, `${name}-4-impact.png`) });
    await page.evaluate(() => document.querySelector("details.calc").open = true);
    s = await hs(); if (s.sw > s.cw) fails.push(`${name}: horizontal scroll after quiz ${JSON.stringify(s)}`);
    const wide = await page.evaluate(() => [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && e.id !== "glow" && !e.closest(".stage"); }).map(e => e.tagName + "." + e.className).slice(0, 8));
    if (wide.length) fails.push(`${name}: elements past right edge ${wide}`);
    await page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; scrollTo(0, 0); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(DIR, `${name}-full.png`), fullPage: true });
    const links = await page.evaluate(() => [...document.querySelectorAll("a[href^=http]")].map(a => a.href));
    console.log(name, "external links", [...new Set(links)].join(", "));
    console.log(name, "network", [...new Set(reqs.map(u => new URL(u).host))].join(", "));
    console.log(name, "console", errs.length ? errs : "clean");
    if (errs.length) fails.push(`${name}: console ${errs.join("; ")}`);
    await page.click("#retake"); await page.waitForTimeout(200);
    if (!(await page.evaluate(() => document.getElementById("score").hidden))) fails.push(`${name}: retake did not hide score`);
    await ctx.close();
  }
  await browser.close();
  console.log(fails.length ? "FAILS:\n" + fails.join("\n") : "ALL CHECKS PASSED");
})();

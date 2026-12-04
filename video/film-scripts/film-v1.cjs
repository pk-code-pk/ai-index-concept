const { chromium } = require('playwright-core');
const W = 1440, H = 900;
(async () => {
  const gl = process.argv[3] === 'metal' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ executablePath: process.argv[2], args: gl });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  // frames straight from the browser, each with its own timestamp; put together afterwards with ffmpeg
  const fs = require('fs'); fs.rmSync('video/frames', { recursive: true, force: true }); fs.mkdirSync('video/frames', { recursive: true });
  const cdp = await ctx.newCDPSession(p); const stamps = []; let n = 0;
  cdp.on('Page.screencastFrame', f => { const name = String(n++).padStart(6, '0') + '.jpg'; fs.writeFileSync('video/frames/' + name, Buffer.from(f.data, 'base64')); stamps.push([name, f.metadata.timestamp]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}) });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const c = document.createElement('div'); c.id = '__cur';
      c.style.cssText = 'position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 0 0 1.5px rgba(0,0,0,.55),0 2px 10px rgba(0,0,0,.5);z-index:2147483647;pointer-events:none;transform:translate(720px,450px);transition:width .12s,height .12s,margin .12s';
      const cap = document.createElement('div'); cap.id = '__cap';
      cap.style.cssText = 'position:fixed;left:50%;bottom:44px;transform:translateX(-50%);max-width:880px;padding:13px 22px;border-radius:14px;background:rgba(12,12,14,.92);border:1px solid rgba(255,255,255,.14);color:#fff;font:500 19px/1.35 Geist,Inter,system-ui,sans-serif;letter-spacing:-.01em;text-align:center;z-index:2147483646;pointer-events:none;opacity:0;transition:opacity .35s';
      document.documentElement.append(c, cap);
      addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX}px,${e.clientY}px)` }, true);
      addEventListener('mousedown', () => { c.style.width = c.style.height = '13px'; c.style.margin = '-6.5px 0 0 -6.5px' }, true);
      addEventListener('mouseup', () => { c.style.width = c.style.height = '18px'; c.style.margin = '-9px 0 0 -9px' }, true);
    });
  });
  const wait = ms => p.waitForTimeout(ms);
  const cap = async t => { await p.evaluate(t => { const c = document.getElementById('__cap'); if (!c) return; if (!t) { c.style.opacity = 0; return } c.textContent = t; c.style.opacity = 1 }, t) };
  let mx = 720, my = 450;
  const moveTo = async (x, y) => { const steps = Math.max(12, Math.round(Math.hypot(x - mx, y - my) / 22)); await p.mouse.move(x, y, { steps }); mx = x; my = y };
  const to = async sel => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); const r = await l.boundingBox(); await moveTo(r.x + r.width / 2, r.y + r.height / 2); return l };
  const click = async sel => { await to(sel); await wait(220); await p.mouse.down(); await wait(70); await p.mouse.up() };
  const scrollTo = (y, ms) => p.evaluate(([y, ms]) => new Promise(res => { const y0 = scrollY, t0 = performance.now(); const e = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const s = now => { const k = Math.min(1, (now - t0) / ms); scrollTo(0, y0 + (y - y0) * e(k)); k < 1 ? requestAnimationFrame(s) : res() }; requestAnimationFrame(s) }), [y, ms]);
  const topOf = id => p.evaluate(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY - 90 : null }, id);
  const type = (t, d = 70) => p.keyboard.type(t, { delay: d });
  const mark = []; const t0 = Date.now(); const scene = n => { mark.push([n, ((Date.now() - t0) / 1000).toFixed(1)]) };

  // 1. landing
  scene('landing');
  await p.goto('http://localhost:5177/'); await wait(5200);
  await cap('Ciridae scored 5,947 investor-backed companies on how they will do in the AI era.'); await wait(3600);
  await cap('This turns that index into a tool: find your score, see what it is worth, talk to Ciridae.'); await wait(3600);

  // 2. route 1: in the index
  scene('search');
  await cap('Route 1. Your company is already in the index.');
  await click('[data-testid=hero-search]'); await wait(700);
  await type('Planet DDS', 85); await wait(900);
  await click('[data-testid=search-result]'); await wait(2600);
  scene('result');
  await cap('Ciridae’s published AI score, with durability and opportunity behind it.'); await moveTo(1080, 340); await wait(3400);
  let y = await topOf('ratings'); if (y !== null) { await cap('The nine ratings behind the score, each against the median for its sector.'); await scrollTo(y, 1500); await wait(3000); await scrollTo(y + 520, 1400); await wait(1600) }
  y = await topOf('context'); if (y !== null) { await cap('Where it sits among all 5,947 scored companies.'); await scrollTo(y, 1500); await wait(3200) }
  y = await topOf('worth'); if (y !== null) {
    await cap('Then the question owners actually ask: what could AI add to profit?'); await scrollTo(y + 200, 1500); await wait(1400);
    await click('[data-testid=in-rev]'); await type('40', 140); await wait(500);
    await click('[data-testid=in-head]'); await type('220', 140); await wait(1400);
    await cap('Revenue per employee rises as AI frees time. The inputs start from this company’s own ratings.'); await moveTo(1000, 560); await wait(4200);
  }
  y = await topOf('handoff'); if (y !== null) { await cap('Every result ends the same way: a link to share, and a way to reach Ciridae.'); await scrollTo(y - 40, 1400); await wait(3000) }

  // 3. route 2: lookalikes
  scene('like');
  await cap('Route 2. Not listed? Compare against public companies scored from their 10-K filings.');
  await p.evaluate(() => { location.hash = '#/like' }); await wait(2200);
  await click('[data-testid=like-v-field-services]'); await wait(600);
  await click('[data-testid=like-rev]'); await type('40', 140); await wait(300);
  await click('[data-testid=like-head]'); await type('220', 140); await wait(1500);
  await click('[data-testid=like-submit]'); await wait(2600);
  scene('like-result');
  await cap('Matched on revenue per employee, and labelled by how close the match is.');
  y = await topOf('comparables'); if (y !== null) { await scrollTo(y, 1400) } else await scrollTo(500, 1400); await wait(4200);

  // 4. five questions
  scene('quiz');
  const refine = p.locator('[data-testid=refine-start]').first();
  if (await refine.count()) {
    await refine.scrollIntoViewIfNeeded(); await wait(500);
    await cap('Five plain questions turn that into a score of your own.');
    await click('[data-testid=refine-start]'); await wait(1500);
    for (const pick of [3, 3, 2, 3, 2]) {
      const o = p.locator('[data-testid=assess-option]').nth(pick); await o.waitFor({ state: 'visible', timeout: 6000 });
      const r = await o.boundingBox(); await moveTo(r.x + r.width / 2, r.y + r.height / 2); await wait(260); await p.mouse.down(); await wait(60); await p.mouse.up(); await wait(450);
      const nx = p.locator('[data-testid=assess-next]').first();
      if (await nx.count() && await nx.isEnabled().catch(() => false)) { const fork = await p.locator('[data-testid=assess-fork]').count(); if (!fork) { await click('[data-testid=assess-next]'); } }
      await wait(750);
    }
    if (await p.locator('[data-testid=fork-borrow]').count()) { await cap('Durability from your answers, opportunity from companies like you.'); await wait(900); await click('[data-testid=fork-borrow]'); await wait(2800) }
    await wait(2200);
  }

  // 5. the index for research
  scene('browse');
  await cap('Behind the tool, the whole index stays open for research.');
  await p.evaluate(() => { location.hash = '#/index' }); await wait(3200);
  await scrollTo(700, 1600); await wait(1800);
  await cap('Every scored company on one chart, by durability and opportunity.');
  await click('header a[href="#/chart"]'); await wait(4200);
  await moveTo(820, 520); await wait(1400);
  await cap('161 investment firms, ranked by the companies they hold.');
  await click('header a[href="#/firms"]'); await wait(3600);
  await cap('And a methodology page that says what is Ciridae’s and what is estimated.');
  await click('header a[href="#/methodology"]'); await wait(2400); await scrollTo(900, 1600); await wait(1800);

  // 6. close
  scene('end');
  await click('[data-testid=site-brand]'); await wait(1800);
  await cap('Find your score. See what it is worth. Talk to Ciridae.'); await wait(4200);
  await cap(''); await wait(900);
  console.log(JSON.stringify({ mark, errs, total: ((Date.now() - t0) / 1000).toFixed(1) }));
  await cdp.send('Page.stopScreencast').catch(() => {});
  const lines = []; for (let i = 0; i < stamps.length; i++) { const d = i + 1 < stamps.length ? Math.max(0.001, stamps[i + 1][1] - stamps[i][1]) : 0.5; lines.push(`file 'frames/${stamps[i][0]}'`, `duration ${d.toFixed(4)}`) }
  if (stamps.length) lines.push(`file 'frames/${stamps[stamps.length - 1][0]}'`);
  fs.writeFileSync('video/list.txt', lines.join('\n'));
  console.log('frames', stamps.length, 'span', stamps.length ? (stamps[stamps.length - 1][1] - stamps[0][1]).toFixed(1) : 0);
  await ctx.close(); await b.close();
})().catch(e => { console.error('FAILED', e.message.slice(0, 600)); process.exit(1) });

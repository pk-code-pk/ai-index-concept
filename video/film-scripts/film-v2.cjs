// v2 capture: no caption bar, real arrow pointer, one take plus a JSON of scene timestamps for Remotion.
// usage: node film-v2.cjs <chrome-headless-shell> metal [W H]
const { chromium } = require('playwright-core');
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const W = +(process.argv[4] || 1920), H = +(process.argv[5] || 1080);
const OUT = path.join(process.env.HOME, 'ciridae-hero/video/public');
const FR = '/private/tmp/claude-501/s/433147063008/scratchpad/frames';
(async () => {
  const gl = process.argv[3] === 'metal' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ executablePath: process.argv[2], args: gl });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const cdp = await ctx.newCDPSession(p); const stamps = []; let n = 0;
  cdp.on('Page.screencastFrame', f => { const name = String(n++).padStart(6, '0') + '.jpg'; fs.writeFileSync(FR + '/' + name, Buffer.from(f.data, 'base64')); stamps.push([name, f.metadata.timestamp]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}) });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const c = document.createElement('div'); c.id = '__cur';
      // macOS style arrow, hotspot at the tip (0,0)
      c.innerHTML = '<svg width="30" height="42" viewBox="0 0 20 28" style="display:block;overflow:visible;transform-origin:0 0;transition:transform .09s"><path d="M1.2 1.2 L1.2 21.6 L6.3 16.9 L9.7 24.9 L13.2 23.4 L9.8 15.6 L16.7 15.6 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-200px,-200px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))';
      document.documentElement.append(c);
      const s = c.firstChild;
      addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX - 2}px,${e.clientY - 2}px)` }, true);
      addEventListener('mousedown', () => { s.style.transform = 'scale(.86)' }, true);
      addEventListener('mouseup', () => { s.style.transform = 'scale(1)' }, true);
    });
  });
  const wait = ms => p.waitForTimeout(ms);
  let mx = -60, my = H + 40;
  // eased pointer travel
  const moveTo = async (x, y, ms) => { const d = Math.hypot(x - mx, y - my); const dur = ms || Math.min(1100, 320 + d * 0.75); const steps = Math.max(8, Math.round(dur / 16)); const x0 = mx, y0 = my; const t0 = Date.now(); for (let i = 1; i <= steps; i++) { const k = i / steps; const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; await p.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); const lag = t0 + dur * k - Date.now(); if (lag > 1) await wait(lag) } mx = x; my = y };
  const to = async sel => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); const r = await l.boundingBox(); await moveTo(r.x + r.width / 2, r.y + r.height / 2); return l };
  const click = async sel => { await to(sel); await wait(200); await p.mouse.down(); await wait(80); await p.mouse.up() };
  const scrollTo = (y, ms) => p.evaluate(([y, ms]) => new Promise(res => { const y0 = scrollY, t0 = performance.now(); const e = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; const s = now => { const k = Math.min(1, (now - t0) / ms); scrollTo(0, y0 + (y - y0) * e(k)); k < 1 ? requestAnimationFrame(s) : res() }; requestAnimationFrame(s) }), [y, ms]);
  const topOf = id => p.evaluate(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY - 90 : null }, id);
  const type = (t, d = 70) => p.keyboard.type(t, { delay: d });
  const marks = []; const scene = n => { marks.push([n, Date.now() / 1000]) };
  const rects = {};
  const snap = async name => { rects[name] = await p.evaluate(() => { const o = {}; const add = (k, el) => { const r = el.getBoundingClientRect(); if (r.width > 4 && r.bottom > 0 && r.top < innerHeight && !o[k]) o[k] = [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; document.querySelectorAll('[data-testid]').forEach(el => add(el.dataset.testid, el)); document.querySelectorAll('section[id],div[id],canvas,svg[role=img]').forEach(el => add('#' + (el.id || el.tagName), el)); o.__scrollY = scrollY; return o }) };

  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: W, maxHeight: H, everyNthFrame: 1 });

  // 1. landing hero, pointer stays off canvas
  await p.goto('http://localhost:5177/'); scene('landing'); await wait(9000); await snap('landing');

  // 2. route 1: search
  scene('search');
  await click('[data-testid=hero-search]'); await wait(600);
  await type('Planet DDS', 80); await wait(900); await snap('search');
  await click('[data-testid=search-result]');
  scene('result'); await wait(2800); await moveTo(W * 0.86, H * 0.78, 700); await wait(2200); await snap('result');
  let y = await topOf('ratings'); scene('ratings'); if (y !== null) { await scrollTo(y, 1300); await wait(2600); await snap('ratings'); await scrollTo(y + 420, 1300); await wait(1500) }
  y = await topOf('context'); scene('context'); if (y !== null) { await scrollTo(y, 1300); await wait(3200); await snap('context') }
  y = await topOf('worth'); scene('worth'); if (y !== null) {
    await scrollTo(y + 120, 1300); await wait(900); await snap('worth0');
    await click('[data-testid=in-rev]'); await type('40', 140); await wait(400);
    await click('[data-testid=in-head]'); await type('220', 140); await wait(700);
    await moveTo(W * 0.9, H * 0.86, 700); await wait(3200); await snap('worth');
  }
  y = await topOf('handoff'); scene('handoff'); if (y !== null) { await scrollTo(y - 40, 1300); await wait(3200); await snap('handoff') }

  // 3. route 2: lookalikes
  await p.evaluate(() => { location.hash = '#/like' }); scene('like'); await wait(1800);
  await click('[data-testid=like-v-field-services]'); await wait(450);
  await click('[data-testid=like-rev]'); await type('40', 130); await wait(250);
  await click('[data-testid=like-head]'); await type('220', 130); await wait(1100); await snap('like');
  await click('[data-testid=like-submit]');
  scene('like-result'); await wait(2600); await moveTo(W * 0.9, H * 0.8, 600); await snap('like-result0');
  y = await topOf('comparables'); await scrollTo(y !== null ? y : 520, 1400); await wait(3600); await snap('like-result');

  // 4. five questions
  const refine = p.locator('[data-testid=refine-start]').first();
  if (await refine.count()) {
    await refine.scrollIntoViewIfNeeded(); await wait(500);
    scene('quiz');
    await click('[data-testid=refine-start]'); await wait(1400); await snap('quiz');
    for (const pick of [3, 3, 2, 3, 2]) {
      const o = p.locator('[data-testid=assess-option]').nth(pick); await o.waitFor({ state: 'visible', timeout: 6000 });
      const r = await o.boundingBox(); await moveTo(r.x + r.width / 2, r.y + r.height / 2); await wait(240); await p.mouse.down(); await wait(70); await p.mouse.up(); await wait(420);
      const nx = p.locator('[data-testid=assess-next]').first();
      if (await nx.count() && await nx.isEnabled().catch(() => false)) { const fork = await p.locator('[data-testid=assess-fork]').count(); if (!fork) { await click('[data-testid=assess-next]') } }
      await wait(700);
    }
    scene('fork'); await wait(900); await snap('fork');
    if (await p.locator('[data-testid=fork-borrow]').count()) { await click('[data-testid=fork-borrow]') }
    scene('own-score'); await wait(2400); await moveTo(W * 0.88, H * 0.8, 600); await wait(2400); await snap('own-score');
  }

  // 5. route 3: nine questions
  await p.evaluate(() => { location.hash = '#/assess' }); scene('assess'); await wait(1800); await snap('assess');
  for (const pick of [3, 2, 3]) {
    const o = p.locator('[data-testid=assess-option]').nth(pick); await o.waitFor({ state: 'visible', timeout: 6000 });
    const r = await o.boundingBox(); await moveTo(r.x + r.width / 2, r.y + r.height / 2); await wait(240); await p.mouse.down(); await wait(70); await p.mouse.up(); await wait(420);
    const nx = p.locator('[data-testid=assess-next]').first();
    if (await nx.count() && await nx.isEnabled().catch(() => false)) await click('[data-testid=assess-next]');
    await wait(800);
  }

  // 6. the index behind the tool
  await p.evaluate(() => { location.hash = '#/index' }); scene('index'); await moveTo(W * 0.92, H * 0.7, 500); await wait(3200); await snap('index');
  await scrollTo(700, 1600); await wait(1800);
  await p.evaluate(() => { location.hash = '#/chart' }); scene('chart'); await wait(4200); await snap('chart');
  await moveTo(W * 0.52, H * 0.5, 900); await wait(900); await moveTo(W * 0.6, H * 0.42, 900); await wait(1600);
  await p.evaluate(() => { location.hash = '#/firms' }); scene('firms'); await moveTo(W * 0.92, H * 0.6, 500); await wait(3000); await snap('firms'); await scrollTo(500, 1500); await wait(1200);
  await p.evaluate(() => { location.hash = '#/methodology' }); scene('methodology'); await wait(2400); await snap('methodology'); await scrollTo(900, 1800); await wait(1500);
  scene('end');
  await cdp.send('Page.stopScreencast').catch(() => {});
  await ctx.close(); await b.close();

  const t0 = stamps[0][1];
  const lines = []; for (let i = 0; i < stamps.length; i++) { const d = i + 1 < stamps.length ? Math.max(0.001, stamps[i + 1][1] - stamps[i][1]) : 0.5; lines.push(`file '${FR}/${stamps[i][0]}'`, `duration ${d.toFixed(4)}`) }
  lines.push(`file '${FR}/${stamps[stamps.length - 1][0]}'`);
  fs.writeFileSync(FR + '/list.txt', lines.join('\n'));
  const span = stamps[stamps.length - 1][1] - t0;
  const scenes = {}; marks.forEach(([n, t], i) => { scenes[n] = { start: +(t - t0).toFixed(3), end: +(((marks[i + 1] || [0, t0 + span])[1]) - t0).toFixed(3) } });
  fs.writeFileSync(path.join(OUT, '..', 'src-scenes.json'), JSON.stringify({ W, H, span, scenes, rects }, null, 1));
  console.log(JSON.stringify({ errs, frames: stamps.length, span: span.toFixed(1), fps: (stamps.length / span).toFixed(1), scenes }));
  execFileSync('/opt/homebrew/bin/ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', FR + '/list.txt', '-vf', 'fps=30', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-g', '6', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'footage.mp4')]);
  console.log('wrote footage.mp4');
})().catch(e => { console.error('FAILED', e.message.slice(0, 600)); process.exit(1) });

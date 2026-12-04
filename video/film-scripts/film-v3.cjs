// v3 capture: separate clips, natural speed, real link clicks, slow eased scrolls, frame gap report.
// usage: node film-v3.cjs <chrome-headless-shell> metal [clip,clip]   (run with nothing else heavy on the machine)
const { chromium } = require('playwright-core');
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const W = 1920, H = 1080;
const OUT = path.join(process.env.HOME, 'ciridae-hero/video/public');
const FR = '/private/tmp/claude-501/s/433147063008/scratchpad/frames3';
const ONLY = process.argv[4] ? process.argv[4].split(',') : null;
(async () => {
  const gl = process.argv[3] === 'metal' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ executablePath: process.argv[2], args: gl });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  fs.mkdirSync(FR, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const cdp = await ctx.newCDPSession(p);
  let cur = null; const clips = {};
  cdp.on('Page.screencastFrame', f => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (!cur) return; const name = String(cur.stamps.length).padStart(5, '0') + '.jpg'; fs.writeFileSync(path.join(cur.dir, name), Buffer.from(f.data, 'base64')); cur.stamps.push([name, f.metadata.timestamp]) });
  const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.addInitScript(() => {
    addEventListener('DOMContentLoaded', () => {
      const c = document.createElement('div'); c.id = '__cur';
      // macOS style arrow, hotspot at the tip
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
  const moveTo = async (x, y, ms) => { const d = Math.hypot(x - mx, y - my); const dur = ms || Math.min(1100, 380 + d * 0.8); const x0 = mx, y0 = my; const t0 = Date.now(); for (;;) { const k = Math.min(1, (Date.now() - t0) / dur); const e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; await p.mouse.move(x0 + (x - x0) * e, y0 + (y - y0) * e); if (k >= 1) break; await wait(8) } mx = x; my = y };
  const to = async sel => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); const r = await l.boundingBox(); await moveTo(r.x + r.width / 2, r.y + r.height / 2); return l };
  const click = async sel => { await to(sel); await wait(180); await p.mouse.down(); await wait(80); await p.mouse.up() };
  // one continuous slow scroll driven by wheel events (the page sets scroll-behavior: smooth, so scripted scrollTo per frame stalls), sine ease, about 380 px per second on average
  const slowScroll = async (y, slow = 1) => { const y0 = await p.evaluate(() => scrollY); const dist = y - y0; const ms = slow * Math.max(900, Math.abs(dist) / 380 * 1000); let done = 0; const s0 = Date.now(); for (;;) { const k = Math.min(1, (Date.now() - s0) / ms); const d = dist * (0.5 - Math.cos(Math.PI * k) / 2) - done; if (Math.abs(d) >= 1) { const step = Math.trunc(d); await p.mouse.wheel(0, step); done += step } if (k >= 1) break; await wait(8) } return ms };
  const topOf = id => p.evaluate(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY - 90 : null }, id);
  const type = (t, d = 95) => p.keyboard.type(t, { delay: d });
  const start = async name => { const dir = path.join(FR, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); cur = { name, dir, stamps: [], ev: {}, t0: Date.now() / 1000 }; clips[name] = cur; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 }) };
  const ev = n => { cur.ev[n] = Date.now() / 1000 };
  const stop = async () => { cur.end = Date.now() / 1000; await cdp.send('Page.stopScreencast').catch(() => {}); await wait(150); cur = null };
  // frame-stepped capture for scrolls: output frame i gets an exact scroll position and one screenshot, so motion is
  // perfectly even however slow the capture runs. Trapezoid speed profile (ease in, constant, ease out).
  const stepped = async (name, y1, hold0, scrollFrames, hold1) => {
    const dir = path.join(FR, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const y0 = await p.evaluate(() => scrollY); const total = hold0 + scrollFrames + hold1; const a = 0.2;
    const ease = t => t < a ? t * t / (2 * a * (1 - a)) : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a * (1 - a)) : (t - a / 2) / (1 - a);
    await cdp.send('Animation.enable'); const t0 = Date.now();
    for (let i = 0; i < total; i++) {
      const k = Math.min(1, Math.max(0, (i - hold0) / scrollFrames)); const y = Math.round(y0 + (y1 - y0) * ease(k));
      await p.evaluate(y => new Promise(res => { scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(res)) }), y);
      await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
      // slow the page's own animations to the capture rate, measured over the first 10 frames
      if (i === 9) { const per = (Date.now() - t0) / 10; await cdp.send('Animation.setPlaybackRate', { playbackRate: Math.min(1, (1000 / 30) / per) }); steppedInfo[name] = { msPerFrame: Math.round(per) } }
    }
    await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
    steppedInfo[name] = { ...steppedInfo[name], frames: total, dist: y1 - y0, pxPerSecAvg: Math.round(Math.abs(y1 - y0) / (scrollFrames / 30)), pxPerSecPeak: Math.round(Math.abs(y1 - y0) / (scrollFrames / 30) / (1 - a)) };
  };
  const steppedInfo = {};
  const want = n => !ONLY || ONLY.includes(n);

  // hero: a fresh load from black, the whole intro, pointer off screen
  // warm pass, not recorded: the dev server compiles each lazy page on first visit, which stalls frames
  await p.goto('http://localhost:5177/'); await wait(6000);
  await p.evaluate(() => { location.hash = '#/result?c=planet-dds' }); await wait(3000);
  for (const id of ['ratings', 'context', 'worth', 'handoff']) { await p.evaluate(id => { const el = document.getElementById(id); if (el) el.scrollIntoView() }, id); await wait(1500) }
  await p.evaluate(() => { location.hash = '#/like' }); await wait(1500);
  await p.evaluate(() => { location.hash = '#/result?v=field-services&rev=40&head=220' }); await wait(2500);
  await p.evaluate(() => scrollTo(0, 700)); await wait(1200);
  await p.evaluate(() => { location.hash = '#/index' }); await wait(2500);
  await p.evaluate(() => { location.hash = '#/chart' }); await wait(3500);
  for (const l of ['layout-sector', 'layout-score', 'layout-map']) { await p.locator('[data-testid=' + l + ']').first().click().catch(() => {}); await wait(1800) }
  await p.goto('about:blank');
  await p.setContent('<html style="background:#000"><body style="background:#000"></body></html>'); await wait(600);
  if (want('hero')) { await start('hero'); await wait(250); ev('goto'); await p.goto('http://localhost:5177/'); await wait(10500); await stop() } else { await p.goto('http://localhost:5177/'); await wait(8000) }

  // result: search, the result page arriving, then one slow scroll down it
  if (want('result') || want('profit')) {
    await start('result'); await wait(500);
    await click('[data-testid=hero-search]'); ev('open'); await wait(650);
    await type('Planet DDS'); ev('typed'); await wait(900);
    await click('[data-testid=search-result]'); ev('arrive'); await wait(900);
    await moveTo(W * 0.84, H * 0.8, 900); await wait(3400);
    await stop();
    // not recorded: visit every section once so nothing mounts mid-scroll, then return to the top
    for (const id of ['ratings', 'context', 'worth', 'handoff']) { await p.evaluate(id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'instant' }) }, id); await wait(1300) }
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(1800);
    // scroll: one slow continuous scroll down the result, frame-stepped
    { const y = await topOf('context'); await stepped('scroll', y, 15, 255, 30); await wait(300) }
    // profit: type revenue and headcount, watch the number roll
    const yw = await topOf('worth'); await slowScroll(yw + 120); await wait(900);
    await start('profit'); await wait(700);
    await click('[data-testid=in-rev]'); await type('40', 160); ev('rev'); await wait(650);
    await click('[data-testid=in-head]'); await type('220', 160); ev('head'); await wait(500);
    await moveTo(W * 0.86, H * 0.84, 800); await wait(5000);
    await stop();
  }

  // like: from the landing page through the form to the matches
  if (want('like')) {
    await p.evaluate(() => { location.hash = '#/' }); await wait(7000); await moveTo(W * 0.1, H * 0.92, 300);
    await start('like'); await wait(500);
    await click('[data-testid=hero-like]'); ev('leave'); await wait(1700);
    await click('[data-testid=like-v-field-services]'); await wait(350);
    await click('[data-testid=like-rev]'); await type('40', 150); await wait(250);
    await click('[data-testid=like-head]'); await type('220', 150); ev('filled'); await wait(700);
    await click('[data-testid=like-submit]'); ev('arrive'); await wait(900); await moveTo(W * 0.86, H * 0.8, 800); await wait(1600);
    ev('still'); await wait(600); await stop();
    // the scroll down to the three matched companies, frame-stepped from exactly where the clip above ends
    { const y = await topOf('comparables'); const yy = y !== null ? y : 520; const y0 = await p.evaluate(() => scrollY); const n = Math.max(30, Math.round(Math.abs(yy - y0) / 380 * 30)); await stepped('likescroll', yy, 15, n, 100 - n > 20 ? 100 - n : 25) }
  }

  // quiz: from the landing search panel into the nine questions, answered at a human pace, through to the result
  if (want('quiz')) {
    await p.evaluate(() => { location.hash = '#/' }); await wait(7000); await moveTo(W * 0.1, H * 0.92, 300);
    await start('quiz'); await wait(500);
    await click('[data-testid=hero-search]'); ev('open'); await wait(1000);
    await click('[data-testid=search-assess]'); ev('assess'); await wait(1600);
    const picks = [3, 2, 3, 1, 3, 2, 3, 2, 3];
    for (let i = 0; i < picks.length; i++) {
      const o = p.locator('[data-testid=assess-option]').nth(picks[i]); await o.waitFor({ state: 'visible', timeout: 6000 }); await wait(650);
      const r = await o.boundingBox(); await moveTo(r.x + r.width * 0.4, r.y + r.height / 2); await wait(200); await p.mouse.down(); await wait(80); await p.mouse.up(); ev('a' + (i + 1)); await wait(550);
      const nx = p.locator('[data-testid=assess-next]').first();
      if (await nx.count() && await nx.isEnabled().catch(() => false)) { await click('[data-testid=assess-next]') }
      ev('n' + (i + 1)); await wait(850);
    }
    ev('arrive'); await moveTo(W * 0.86, H * 0.8, 800); await wait(5500);
    await stop();
  }

  // chart: click through to the chart, switch views so the dots travel, then home so the logo flies back out
  if (want('chart')) {
    await p.evaluate(() => { location.hash = '#/index' }); await wait(3500); await moveTo(W * 0.8, H * 0.5, 300);
    await start('chart'); await wait(500);
    await click('[data-testid=nav-chart]'); ev('nav'); await wait(1200); await moveTo(W * 0.86, H * 0.42, 600); await wait(700);
    ev('scroll'); await slowScroll(170); await wait(900);
    await click('[data-testid=layout-sector]'); ev('sector'); await wait(2800);
    await click('[data-testid=layout-score]'); ev('score'); await wait(2800);
    await click('[data-testid=layout-map]'); ev('map'); await wait(2400);
    await click('[data-testid=site-brand]'); ev('home'); await wait(700); await moveTo(W * 0.08, H * 0.95, 700); await wait(4500);
    await stop();
  }
  await ctx.close(); await b.close();

  // assemble after the browser is closed, one ffmpeg at a time
  const report = {};
  for (const [name, c] of Object.entries(clips)) {
    const s = c.stamps; if (!s.length) continue; const t0 = s[0][1];
    const lines = []; const gaps = []; const wp = c.warp;
    const T = t => !wp || t <= wp[0] ? t - t0 : t <= wp[1] ? wp[0] - t0 + (t - wp[0]) / wp[2] : wp[0] - t0 + (wp[1] - wp[0]) / wp[2] + (t - wp[1]);
    for (let i = 0; i < s.length; i++) { const d = i + 1 < s.length ? Math.max(0.0005, T(s[i + 1][1]) - T(s[i][1])) : Math.max(0.05, T(c.end) - T(s[i][1])); if (d > 0.06) gaps.push([+T(s[i][1]).toFixed(2), Math.round(d * 1000)]); lines.push(`file '${c.dir}/${s[i][0]}'`, `duration ${d.toFixed(4)}`) }
    lines.push(`file '${c.dir}/${s[s.length - 1][0]}'`);
    fs.writeFileSync(path.join(c.dir, 'list.txt'), lines.join('\n'));
    const evs = {}; for (const k in c.ev) evs[k] = +T(c.ev[k]).toFixed(2);
    report[name] = { dur: +T(c.end).toFixed(2), frames: s.length, fps: +(s.length / (c.end - t0)).toFixed(1), ev: evs, gaps };
    execFileSync('/opt/homebrew/bin/ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(c.dir, 'list.txt'), '-vf', 'fps=30', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-g', '6', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, name + '.mp4')]);
  }
  for (const name of Object.keys(steppedInfo)) { execFileSync('/opt/homebrew/bin/ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(FR, name, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-g', '6', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, name + '.mp4')]); console.log('stepped', name, JSON.stringify(steppedInfo[name])) }
  fs.writeFileSync(path.join(FR, 'report-' + (ONLY ? ONLY.join('-') : 'all') + '.json'), JSON.stringify(report));
  for (const n in report) { const r = report[n]; console.log(n, 'dur', r.dur, 'frames', r.frames, 'fps', r.fps, 'ev', JSON.stringify(r.ev)); console.log('  gaps>60ms', r.gaps.length, JSON.stringify(r.gaps).slice(0, 900)) }
  console.log('errs', JSON.stringify(errs));
})().catch(e => { console.error('FAILED', e.message.slice(0, 600)); process.exit(1) });

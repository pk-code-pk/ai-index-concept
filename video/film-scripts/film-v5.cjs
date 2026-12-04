// v5 capture. Real-time screencast clips for animation scenes (1920x1080, 1x), then frame-stepped 2x clips for
// every scroll, with a virtual clock so the page's own motion advances exactly one frame per screenshot.
// usage: node film-v5.cjs <chrome-headless-shell> metal [rt|step|hero|all]   (run with nothing else heavy on the machine)
const { chromium } = require('playwright-core');
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const W = 1920, H = 1080;
const OUT = path.join(process.env.HOME, 'ciridae-hero/video/public');
const FR = '/tmp/cir-work/frames5';
const MODE = process.argv[4] || 'all';
const FF = '/opt/homebrew/bin/ffmpeg';
const URL0 = 'http://localhost:5177/';
(async () => {
  const gl = process.argv[3] === 'metal' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ executablePath: process.argv[2], args: gl });
  fs.mkdirSync(FR, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const report = { rt: {}, step: {}, rects: {} };

  if (MODE === 'rt' || MODE === 'all' || MODE === 'hero') {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    let cur = null; const clips = {};
    cdp.on('Page.screencastFrame', f => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (!cur) return; const name = String(cur.stamps.length).padStart(5, '0') + '.jpg'; fs.writeFileSync(path.join(cur.dir, name), Buffer.from(f.data, 'base64')); cur.stamps.push([name, f.metadata.timestamp]) });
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
    const type = (t, d = 95) => p.keyboard.type(t, { delay: d });
    const start = async name => { const dir = path.join(FR, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); cur = { name, dir, stamps: [], ev: {} }; clips[name] = cur; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 }) };
    const ev = n => { cur.ev[n] = Date.now() / 1000 };
    const stop = async () => { cur.end = Date.now() / 1000; await cdp.send('Page.stopScreencast').catch(() => {}); await wait(150); cur = null };
    const hash = async h => { await p.evaluate(h => { location.hash = h }, h) };

    // warm pass, not recorded: the dev server compiles each lazy page on first visit
    await p.goto(URL0); await wait(6000);
    await hash('#/like'); await wait(1500);
    await hash('#/result?v=field-services&rev=40&head=220'); await wait(2500);
    await hash('#/assess'); await wait(1500);
    await hash('#/index'); await wait(2500);
    await hash('#/chart'); await wait(3500);
    for (const l of ['layout-sector', 'layout-score', 'layout-map']) { await p.locator('[data-testid=' + l + ']').first().click().catch(() => {}); await wait(1800) }
    await p.goto('about:blank');
    await p.setContent('<html style="background:#000"><body style="background:#000"></body></html>'); await wait(600);

    // hero: a fresh load from black, the whole intro, pointer off screen
    await start('hero'); await wait(250); ev('goto'); await p.goto(URL0); await wait(12600); await stop();

    if (MODE !== 'hero') {
    // like: from the landing page through the form to the matches arriving; ends still at the top of the result
    await moveTo(W * 0.1, H * 0.92, 300);
    await start('like'); await wait(500);
    await click('[data-testid=hero-like]'); ev('leave'); await wait(1700);
    await click('[data-testid=like-v-field-services]'); ev('picked'); await wait(350);
    await click('[data-testid=like-rev]'); await type('40', 150); await wait(250);
    await click('[data-testid=like-head]'); await type('220', 150); ev('filled'); await wait(700);
    await click('[data-testid=like-submit]'); ev('arrive'); await wait(700); await moveTo(W - 4, H * 0.62, 800); await wait(2400);
    ev('still'); await wait(500); await stop();

    // quiz: from the landing search panel into the nine questions, answered at a human pace, through to the result
    await hash('#/'); await wait(7000); await moveTo(W * 0.1, H * 0.92, 300);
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
    ev('arrive'); await moveTo(W - 4, H * 0.62, 800); await wait(5500);
    report.rects.quiz = await p.evaluate(() => { const o = {}; for (const t of ['result-score', 'result-name']) { const el = document.querySelector('[data-testid=' + t + ']'); if (el) { const r = el.getBoundingClientRect(); o[t] = [r.x, r.y, r.width, r.height].map(Math.round) } } return o });
    await stop();

    // chart: arrive on the chart, then two view changes so the dots travel
    await hash('#/chart'); await wait(3500);
    await p.evaluate(() => scrollTo({ top: 170, behavior: 'instant' })); await wait(800); await moveTo(W * 0.86, H * 0.42, 300);
    await click('[data-testid=layout-map]'); await wait(2500); await moveTo(W * 0.86, H * 0.42, 500); await wait(800);
    report.rects.chart = await p.evaluate(() => { const o = { scrollY }; const add = (k, el) => { if (el) { const r = el.getBoundingClientRect(); o[k] = [r.x, r.y, r.width, r.height].map(Math.round) } }; document.querySelectorAll('canvas').forEach((el, i) => add('canvas' + i, el)); add('field', document.querySelector('[data-testid=company-field]')); return o });
    await start('chart'); await wait(1900);
    await click('[data-testid=layout-sector]'); ev('sector'); await wait(700); await moveTo(W * 0.86, H * 0.42, 600); await wait(2100);
    await click('[data-testid=layout-score]'); ev('score'); await wait(700); await moveTo(W * 0.86, H * 0.42, 600); await wait(2600);
    await stop();
    }
    await ctx.close();

    for (const [name, c] of Object.entries(clips)) {
      const s = c.stamps; if (!s.length) continue; const t0 = s[0][1]; const lines = []; const gaps = [];
      for (let i = 0; i < s.length; i++) { const d = i + 1 < s.length ? Math.max(0.0005, s[i + 1][1] - s[i][1]) : Math.max(0.05, c.end - s[i][1]); if (d > 0.05) gaps.push([+(s[i][1] - t0).toFixed(2), Math.round(d * 1000)]); lines.push(`file '${c.dir}/${s[i][0]}'`, `duration ${d.toFixed(4)}`) }
      lines.push(`file '${c.dir}/${s[s.length - 1][0]}'`);
      fs.writeFileSync(path.join(c.dir, 'list.txt'), lines.join('\n'));
      const evs = {}; for (const k in c.ev) evs[k] = +(c.ev[k] - t0).toFixed(2);
      report.rt[name] = { dur: +(c.end - t0).toFixed(2), frames: s.length, ev: evs, gaps };
    }
    report.rtDirs = Object.fromEntries(Object.entries(clips).map(([n, c]) => [n, c.dir]));
  }

  if (MODE === 'step' || MODE === 'all') {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); const wait = ms => p.waitForTimeout(ms);
    const CLIP = { x: 300, y: 0, width: 1400, height: 1080 };
    // virtual clock, installed once the page has settled: JS time and CSS animations advance only when stepped
    const installClock = () => p.evaluate(() => {
      if (window.__step) return;
      const real = performance.now.bind(performance); let vt = real(); const d0 = Date.now() - vt; let q = new Map(), id = 1;
      performance.now = () => vt; Date.now = () => Math.round(d0 + vt);
      window.requestAnimationFrame = cb => { q.set(id, cb); return id++ }; window.cancelAnimationFrame = i => { q.delete(i) };
      window.__step = ms => {
        vt += ms; const curq = q; q = new Map(); for (const cb of curq.values()) { try { cb(vt) } catch (e) {} }
        for (const a of document.getAnimations()) {
          if (a.timeline !== document.timeline) continue;
          try { if (a.playState === 'running') a.pause(); if (a.playState !== 'paused') continue; const t = (Number(a.currentTime) || 0) + ms; const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity; if (t >= end) a.finish(); else a.currentTime = t } catch (e) {}
        }
      };
    });
    const topOf = id => p.evaluate(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY - 90 : null }, id);
    const rect = sel => p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }, sel);
    // output frame i gets an exact scroll position, one clock step and one screenshot; trapezoid speed profile
    const stepped = async (name, y1, hold0, scrollFrames, hold1) => {
      const dir = path.join(FR, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const y0 = await p.evaluate(() => scrollY); const total = hold0 + scrollFrames + hold1; const a = 0.2; const t0 = Date.now();
      const ease = t => t < a ? t * t / (2 * a * (1 - a)) : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a * (1 - a)) : (t - a / 2) / (1 - a);
      for (let i = 0; i < total; i++) {
        const k = Math.min(1, Math.max(0, (i - hold0) / scrollFrames)); const y = Math.round(y0 + (y1 - y0) * ease(k));
        await p.evaluate(y => new Promise(res => { scrollTo({ top: y, behavior: 'instant' }); setTimeout(() => { window.__step(1000 / 30); setTimeout(res, 12) }, 12) }), y);
        await p.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90, clip: CLIP });
      }
      report.step[name] = { frames: total, y0, y1, msPerFrame: Math.round((Date.now() - t0) / total), pxPerSecAvg: Math.round(Math.abs(y1 - y0) / (scrollFrames / 30)), pxPerSecPeak: Math.round(Math.abs(y1 - y0) / (scrollFrames / 30) / (1 - a)), dir };
    };

    // the Planet DDS result: visit every section once so nothing mounts mid-scroll, then one slow scroll
    await p.goto(URL0 + '#/result?c=planet-dds'); await wait(5000);
    for (const id of ['ratings', 'context', 'worth', 'handoff']) { await p.evaluate(id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'instant' }) }, id); await wait(1300) }
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(1800);
    report.rects.result = { score: await rect('[data-testid=result-score]'), name: await rect('[data-testid=result-name]'), ratings: await rect('[data-testid=index-rating]') };
    await installClock();
    { const y = await topOf('context'); await stepped('scroll', y, 15, 195, 30) }

    // the lookalike result: scroll to the three matched companies, then on to the profit estimate
    await p.goto('about:blank'); await p.goto(URL0 + '#/result?v=field-services&rev=40&head=220'); await wait(5000);
    await installClock();
    { const y = await topOf('comparables'); const yy = y !== null ? y : 520; await stepped('likescroll', yy, 15, 45, 60); report.rects.rows = await p.evaluate(() => [...document.querySelectorAll('[data-testid=comparable-row]')].map(el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) })) }
    { const y = await topOf('worth'); const y0 = await p.evaluate(() => scrollY); const yy = y + 60; const n = Math.max(30, Math.round(Math.abs(yy - y0) / 400 * 30)); await stepped('profitscroll', yy, 8, n, 180 - 8 - n); report.rects.worth = { uplift: await rect('[data-testid=out-uplift]'), note: await rect('[data-testid=out-uplift-note]'), section: await rect('#worth'), rpe: await rect('[data-testid=out-rpe]'), text: await p.evaluate(() => { const el = document.getElementById('worth'); return el ? el.innerText.slice(0, 400) : null }) } }
    await ctx.close();
  }
  await b.close();

  // assemble after the browser is closed, one ffmpeg at a time
  for (const [name, dir] of Object.entries(report.rtDirs || {})) execFileSync(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', 'fps=30', '-c:v', 'libx264', '-preset', 'fast', '-crf', '14', '-g', '6', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, name + '.mp4')]);
  for (const [name, s] of Object.entries(report.step)) execFileSync(FF, ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(s.dir, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'fast', '-crf', '15', '-g', '6', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, name + '.mp4')]);
  fs.writeFileSync(path.join(FR, 'report-' + MODE + '.json'), JSON.stringify(report, null, 1));
  for (const n in report.rt) { const r = report.rt[n]; console.log(n, 'dur', r.dur, 'frames', r.frames, 'ev', JSON.stringify(r.ev)); console.log('  gaps>50ms', r.gaps.length, JSON.stringify(r.gaps).slice(0, 500)) }
  for (const n in report.step) { const { dir, ...r } = report.step[n]; console.log('stepped', n, JSON.stringify(r)) }
  console.log('rects', JSON.stringify(report.rects));
})().catch(e => { console.error('FAILED', e.message.slice(0, 600)); process.exit(1) });

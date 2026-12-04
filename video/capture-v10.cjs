// v10 capture (match, quiz, profit and chart, from v9): after each click the pointer fades out instead of resting on a label; the pointer rests on empty row space or on an answer's radio, never on text; the quiz's
// Next pill is hidden so no crop slices it; the result page after the quiz starts with no pointer.
// v9 capture: every clip is frame-stepped at exactly 30 fps with a virtual clock, deviceScaleFactor 2.
// The page's JS time (performance.now, Date.now, requestAnimationFrame, timers of 8 ms and up) and its CSS
// animations advance by exactly 1000/30 ms per screenshot, so no frame is ever duplicated or dropped.
// usage: node film-v9.cjs <chrome-headless-shell> metal [hero,scroll,like,profit,quiz,chart]
const { chromium } = require('playwright-core');
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process');
const W = 1920, H = 1080, DT = 1000 / 30;
const OUT = path.join(process.env.HOME, 'ciridae-hero/video/public');
const FR = '/tmp/cir-work/frames10';
const ONLY = process.argv[4] ? process.argv[4].split(',') : null;
const want = n => !ONLY || ONLY.includes(n);
const FF = '/opt/homebrew/bin/ffmpeg';
const URL0 = 'http://localhost:5177/';
const HI = { x: 300, y: 0, width: 1400, height: 1080 };

const CLOCK = freezeLong => {
  if (window.__step) return;
  let vt = performance.now(); const d0 = Date.now() - vt;
  const rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window), rCI = window.clearInterval.bind(window);
  let raf = new Map(), rid = 1; const timers = new Map(); let tid = 1e7;
  performance.now = () => vt; Date.now = () => Math.round(d0 + vt);
  window.requestAnimationFrame = cb => { raf.set(rid, cb); return rid++ };
  window.cancelAnimationFrame = i => { raf.delete(i) };
  window.setTimeout = (fn, ms = 0, ...a) => { if (!(ms >= 8)) return rST(fn, ms, ...a); const id = tid++; timers.set(id, { t: vt + ms, fn, a }); return id };
  window.clearTimeout = i => { if (timers.has(i)) timers.delete(i); else rCT(i) };
  window.setInterval = (fn, ms = 0, ...a) => { const every = Math.max(4, ms); const id = tid++; timers.set(id, { t: freezeLong && every >= 2000 ? Infinity : vt + every, fn, a, every }); return id };
  window.clearInterval = i => { if (timers.has(i)) timers.delete(i); else rCI(i) };
  // libraries that start animations at an explicit time read our clock, so map that onto the stepped animation time
  try {
    const tl = Object.getOwnPropertyDescriptor(AnimationTimeline.prototype, 'currentTime'); if (tl) Object.defineProperty(AnimationTimeline.prototype, 'currentTime', { configurable: true, get() { return this === document.timeline ? vt : tl.get.call(this) } });
    const st = Object.getOwnPropertyDescriptor(Animation.prototype, 'startTime'); if (st) Object.defineProperty(Animation.prototype, 'startTime', { configurable: true, get() { return st.get.call(this) }, set(v) { if (v == null || this.timeline !== document.timeline) st.set.call(this, v); else { try { this.currentTime = Math.max(0, vt - Number(v)) } catch (e) {} } } });
  } catch (e) {}
  // animations inside shadow roots (the rolling numbers) are not listed by document.getAnimations, so track them
  const made = new Set(); const ea = Element.prototype.animate;
  Element.prototype.animate = function (...args) { const an = ea.apply(this, args); made.add(an); return an };
  window.__step = ms => {
    vt += ms;
    for (let guard = 0; guard < 40; guard++) {
      const due = [...timers].filter(([, t]) => t.t <= vt).sort((a, b) => a[1].t - b[1].t); if (!due.length) break;
      for (const [id, t] of due) { if (!timers.has(id)) continue; if (t.every) t.t += t.every; else timers.delete(id); try { if (typeof t.fn === 'function') t.fn(...t.a) } catch (e) {} }
    }
    const q = raf; raf = new Map(); for (const cb of q.values()) { try { cb(vt) } catch (e) {} }
    const all = new Set(document.getAnimations()); for (const a of made) { if (a.playState === 'finished' || a.playState === 'idle') made.delete(a); else all.add(a) }
    for (const a of all) {
      if (a.timeline !== document.timeline || a.playState === 'finished' || a.playState === 'idle') continue;
      try { const t = (typeof a.currentTime === 'number' ? a.currentTime : 0) + ms; const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity; if (isFinite(end) && t >= end) a.finish(); else a.currentTime = t } catch (e) {}
    }
  };
};
const CURSOR = () => {
  addEventListener('DOMContentLoaded', () => {
    const c = document.createElement('div'); c.id = '__cur';
    // macOS style arrow, hotspot at the tip
    c.innerHTML = '<svg width="30" height="42" viewBox="0 0 20 28" style="display:block;overflow:visible;transform-origin:0 0"><path d="M1.2 1.2 L1.2 21.6 L6.3 16.9 L9.7 24.9 L13.2 23.4 L9.8 15.6 L16.7 15.6 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;transform:translate(-200px,-200px);filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))';
    document.documentElement.append(c);
    const s = c.firstChild;
    addEventListener('mousemove', e => { c.style.transform = `translate(${e.clientX - 2}px,${e.clientY - 2}px)` }, true);
    addEventListener('mousedown', () => { s.style.transform = 'scale(.86)' }, true);
    addEventListener('mouseup', () => { s.style.transform = 'scale(1)' }, true);
  });
};

(async () => {
  const gl = process.argv[3] === 'metal' ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const b = await chromium.launch({ executablePath: process.argv[2], args: gl });
  fs.mkdirSync(FR, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
  const report = { clips: {}, rects: {} };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const cosE = t => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, t))) / 2;
  const trap = t => { const a = 0.2; return t < a ? t * t / (2 * a * (1 - a)) : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a * (1 - a)) : (t - a / 2) / (1 - a) };

  // one page per clip: a fresh context keeps each capture independent; the dev server stays warm across them
  const session = async (freezeLong, withCursor) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    await p.addInitScript(CLOCK, freezeLong); if (withCursor) await p.addInitScript(CURSOR);
    await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.0001 });
    const s = { ctx, p, mx: -60, my: H + 40, plan: null, f: 0, dir: null, clip: null };
    s.step = async (n = 1) => { for (let i = 0; i < n; i++) await p.evaluate(ms => new Promise(res => { window.__step(ms); setTimeout(res, 0) }), DT) };
    s.begin = (name, clip) => { s.dir = path.join(FR, name); fs.rmSync(s.dir, { recursive: true, force: true }); fs.mkdirSync(s.dir, { recursive: true }); s.f = 0; s.clip = clip; s.name = name; s.t0 = Date.now() };
    // one output frame: advance pointer travel, run this frame's actions, step the clock, screenshot
    s.frame = async (acts = {}) => {
      if (s.plan) { const { x0, y0, x1, y1, f0, f1 } = s.plan; const k = Math.min(1, (s.f - f0) / Math.max(1, f1 - f0)); const e = ease(k); s.mx = x0 + (x1 - x0) * e; s.my = y0 + (y1 - y0) * e; await p.mouse.move(s.mx, s.my); if (k >= 1) s.plan = null }
      if (acts[s.f]) await acts[s.f]();
      await s.step();
      await p.screenshot({ path: path.join(s.dir, String(s.f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92, ...(s.clip ? { clip: s.clip } : {}) });
      s.f++;
    };
    s.run = async (n, acts) => { for (let i = 0; i < n; i++) await s.frame(acts) };
    s.end = () => { report.clips[s.name] = { frames: s.f, msPerFrame: Math.round((Date.now() - s.t0) / Math.max(1, s.f)), dir: s.dir } };
    s.box = async sel => { const l = p.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: 8000 }); return l.boundingBox() };
    s.glide = async (target, frames, fx = 0.5) => { const r = typeof target === 'string' ? await s.box(target) : null; const x = r ? r.x + r.width * fx : target[0], y = r ? r.y + r.height / 2 : target[1]; s.plan = { x0: s.mx, y0: s.my, x1: x, y1: y, f0: s.f, f1: s.f + frames } };
    s.down = () => p.mouse.down(); s.up = () => p.mouse.up();
    // the pointer fades out over six frames after a click (and back in, out of the picture, before its next move)
    s.alpha = a => p.evaluate(a => { const c = document.getElementById('__cur'); if (c) c.style.opacity = String(a) }, a);
    s.fadeOut = (acts, f) => { for (let k = 1; k <= 6; k++) acts[f + k] = () => s.alpha(1 - k / 6) };
    s.park = async (x, y) => { await p.mouse.move(x, y); s.mx = x; s.my = y; await s.alpha(1) };
    s.scrollTo = y => p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y);
    s.topOf = id => p.evaluate(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + scrollY - 90 : null }, id);
    s.rect = sel => p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }, sel);
    // settle without recording: virtual time still has to move for anything to happen
    s.settle = async (frames, realMs = 0) => { for (let i = 0; i < frames; i++) { await s.step(); if (realMs) await p.waitForTimeout(realMs) } };
    return s;
  };

  // warm pass with a plain page so the dev server has compiled every lazy route
  { const ctx = await b.newContext({ viewport: { width: W, height: H } }); const p = await ctx.newPage();
    await p.goto(URL0); await p.waitForTimeout(5000);
    for (const h of ['#/result?c=planet-dds', '#/like?v=field-services', '#/result?v=field-services&rev=40&head=220', '#/assess', '#/chart']) { await p.evaluate(h => { location.hash = h }, h); await p.waitForTimeout(2500) }
    for (const l of ['layout-sector', 'layout-firm', 'layout-score', 'layout-map']) { await p.locator('[data-testid=' + l + ']').first().click().catch(() => {}); await p.waitForTimeout(1500) }
    await ctx.close(); }

  const HIDE_NAV = () => { const sh = new CSSStyleSheet(); sh.replaceSync('[data-testid=site-header],[data-testid=site-header-backing]{opacity:0!important;pointer-events:none!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh] };
  const rectsOf = (s, sel) => s.p.evaluate(sel => [...document.querySelectorAll(sel)].map(el => { const r = el.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map(v => Math.round(v * 10) / 10) }), sel);

  // hero: the landing page loading from black with the site navigation left out; placeholder frozen on one name
  if (want('hero')) {
    const s = await session(true, false); await s.p.addInitScript(HIDE_NAV); s.begin('hero', null);
    await s.p.goto(URL0, { waitUntil: 'load' });
    await s.run(130);
    s.end(); await s.ctx.close();
  }

  // scroll: the Planet DDS result. A short hold on the score, down to the rating rows, a rest, on to the quadrant
  // map. Rest positions put a gap between blocks on the plate's bottom edge (the plate shows VIEW page pixels).
  if (want('scroll')) {
    const VIEW = 620;
    const s = await session(false, false);
    await s.p.goto(URL0 + '#/result?c=planet-dds', { waitUntil: 'load' }); await s.settle(150, 20);
    for (const id of ['ratings', 'context', 'worth', 'handoff']) { await s.p.evaluate(id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'instant' }) }, id); await s.settle(40, 15) }
    await s.scrollTo(0); await s.settle(60, 15);
    const rows = await rectsOf(s, '[data-testid=index-rating]'); const qc = (await rectsOf(s, '#context [data-testid=quadrant-chart]'))[0];
    // three eased steps: the durability rows (landing on frame 181), the opportunity rows (241), the quadrant map (301)
    const yD = Math.round(rows[0][1] - 150), yO = Math.round(rows[5][1] - 150), yC = Math.round(qc[1] - 84);
    report.rects.result = { score: await s.rect('[data-testid=result-score]'), rows, qc, yD, yO, yC,
      ring: await s.p.evaluate(() => { const el = document.querySelector('[data-testid=result-score]'); const c = getComputedStyle(el); const lab = el.parentElement.querySelector('span:last-child'); const lr = lab.getBoundingClientRect(); const lc = getComputedStyle(lab); const box = el.closest('[role=progressbar], .relative') || el.parentElement.parentElement; const br = box.getBoundingClientRect(); return { fontSize: c.fontSize, letterSpacing: c.letterSpacing, fontWeight: c.fontWeight, fontFamily: c.fontFamily.slice(0, 70), lineHeight: c.lineHeight, features: c.fontFeatureSettings, label: [lr.x, lr.y, lr.width, lr.height].map(v => Math.round(v * 10) / 10), labelFont: lc.fontSize, labelColor: lc.color, labelText: lab.textContent, box: [br.x, br.y, br.width, br.height].map(v => Math.round(v * 10) / 10) } }),
      h1: await s.p.evaluate(() => { const el = document.querySelector('[data-testid=result-name]'); const c = getComputedStyle(el); return { fontFamily: c.fontFamily.slice(0, 70), fontWeight: c.fontWeight, letterSpacing: c.letterSpacing, fontSize: c.fontSize, features: c.fontFeatureSettings } }) };
    s.begin('scroll', HI);
    // rests of 3 to 4 s on the score, the durability rows, the opportunity rows and the map, joined by 16-frame
    // moves. Moving frames are rendered as four sub-frames a quarter of a frame apart and averaged: real motion blur.
    const seg = [[0, 120, 0, 0], [120, 136, 0, yD], [136, 240, yD, yD], [240, 256, yD, yO], [256, 345, yO, yO], [345, 361, yO, yC], [361, 490, yC, yC]];
    const blurDir = path.join(FR, 'scroll_sub'); fs.rmSync(blurDir, { recursive: true, force: true }); fs.mkdirSync(blurDir, { recursive: true }); const blurred = [];
    for (let i = 0; i < 490; i++) {
      const [f0, f1, a, bb] = seg.find(g => i >= g[0] && i < g[1]);
      if (a === bb) { await s.scrollTo(Math.round(a)); await s.frame(); continue }
      for (let k = 0; k < 4; k++) {
        await s.scrollTo(Math.round(a + (bb - a) * cosE((i + (k + 1) / 4 - f0) / (f1 - f0))));
        await s.p.evaluate(ms => new Promise(res => { window.__step(ms); setTimeout(res, 0) }), DT / 4);
        await s.p.screenshot({ path: path.join(blurDir, i + '_' + k + '.jpg'), type: 'jpeg', quality: 92, clip: HI });
      }
      blurred.push(i); fs.copyFileSync(path.join(blurDir, i + '_3.jpg'), path.join(s.dir, String(s.f).padStart(5, '0') + '.jpg')); s.f++;
    }
    report.blurred = { dir: s.dir, sub: blurDir, frames: blurred };
    s.end(); await s.ctx.close();
  }

  // match: the lookalike result from its first painted frame, down to the three matched companies, then the
  // pointer visits each of them
  if (want('match')) {
    const s = await session(false, true);
    await s.p.goto(URL0 + '#/result?v=field-services&rev=40&head=220', { waitUntil: 'load' });
    for (let i = 0; i < 200; i++) { await s.step(); if (await s.p.evaluate(() => !!document.querySelector('[data-testid=result-name]'))) break }
    await s.p.mouse.move(W - 6, 760); s.mx = W - 6; s.my = 760;
    s.begin('match', HI);
    await s.run(56);
    const y = await s.topOf('comparables'); const yy = y !== null ? y : 520; report.rects.matchY = yy;
    for (let i = 0; i < 60; i++) { await s.scrollTo(Math.round(yy * trap((i + 1) / 60))); await s.frame() }
    const rows = await s.p.evaluate(() => [...document.querySelectorAll('[data-testid=comparable-row]')].map(el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }));
    report.rects.rows = rows; report.rects.scale = await s.rect('[data-testid=scale-note]'); report.rects.compHead = await s.p.evaluate(() => { const h = document.querySelector('#comparables h2, #comparables h3'); if (!h) return null; const r = h.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) });
    // the hotspot rests in the empty space between a row's text and its score
    const rest = r => [r[0] + r[2] - 200, r[1] + r[3] / 2];
    // the pointer visits the three matched companies in turn, arriving on beats
    const f0 = s.f; await s.run(250 - f0, { [140]: () => s.glide(rest(rows[0]), 24), [176]: () => s.glide(rest(rows[1]), 14), [206]: () => s.glide(rest(rows[2]), 14) });
    s.end(); await s.ctx.close();
  }

  // profit: the estimate on the lookalike result, on its heading; one tab is opened on frame 60
  if (want('profit')) {
    const s = await session(false, true);
    await s.p.goto(URL0 + '#/result?v=field-services&rev=40&head=220', { waitUntil: 'load' }); await s.settle(150, 20);
    const y = (await s.topOf('worth')) + 40; await s.scrollTo(y); await s.settle(60, 15);
    report.rects.worth = { uplift: await s.rect('[data-testid=out-uplift]'), note: await s.rect('[data-testid=out-uplift-note]'), section: await s.rect('#worth'), cash: await s.rect('[data-testid=tab-cash]'), rpe: await s.rect('[data-testid=out-rpe]'), addrev: await s.rect('[data-testid=out-addrev]'), margin: await s.rect('[data-testid=out-margin]'), how: await s.rect('[data-testid=how-trigger]'), assume: await s.rect('[data-testid=assumptions-trigger]'),
      style: await s.p.evaluate(() => { const el = document.querySelector('[data-testid=out-uplift]'); const c = getComputedStyle(el); const rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect(); return { fontSize: c.fontSize, letterSpacing: c.letterSpacing, fontWeight: c.fontWeight, fontFamily: c.fontFamily.slice(0, 60), lineHeight: c.lineHeight, text: [r.x, r.y, r.width, r.height].map(v => Math.round(v * 10) / 10) } }) };
    await s.p.mouse.move(1560, 900); s.mx = 1560; s.my = 900;
    s.begin('profit', HI);
    report.rects.cards = await s.p.evaluate(() => ['out-uplift', 'in-rev'].map(t => { let el = document.querySelector('[data-testid=' + t + ']'); while (el && !(parseFloat(getComputedStyle(el).borderTopLeftRadius) >= 8 && el.getBoundingClientRect().width > 300 && el.getBoundingClientRect().height > 250)) el = el.parentElement; if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }));
    { const acts = { 32: () => s.glide('[data-testid=tab-cash]', 24), 58: s.down, 60: s.up, 80: () => s.park(1560, 900), 96: () => s.glide('[data-testid=tab-ops]', 18), 118: s.down, 120: s.up, 134: () => s.glide([1560, 900], 30) };
      s.fadeOut(acts, 60); s.fadeOut(acts, 120); await s.run(200, acts); }
    s.end(); await s.ctx.close();
  }

  // quiz: all nine questions in one take, an answer on every beat (15 frames);
  // qres: the result page from its first painted frame, the ring drawing, then down to its quadrant map
  if (want('quiz')) {
    const s = await session(false, true);
    await s.p.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '[data-testid=assess-next]{visibility:hidden!important}'; document.head.append(st) }) });
    await s.p.goto(URL0 + '#/assess', { waitUntil: 'load' }); await s.settle(120, 20);
    const picks = [3, 2, 3, 1, 3, 2, 3, 2, 3];
    const obox = async i => { const o = s.p.locator('[data-testid=assess-option]').nth(picks[i]); await o.waitFor({ state: 'visible', timeout: 8000 }); return o.boundingBox() };
    let r = await obox(0); await s.p.mouse.move(r.x + r.width * 0.75, r.y + r.height + 150); s.mx = r.x + r.width * 0.75; s.my = r.y + r.height + 150;
    report.rects.quizbar = await s.rect('[data-testid=assess-progress]');
    s.begin('quiz', HI);
    const acts = {};
    // the first answer lands on beat 4 (frame 60) and the ninth on frame 180, which submits the form by itself
    for (let i = 0; i < 9; i++) { const f = 15 * (i + 4); acts[f - 11] = async () => { const b2 = await obox(i); await s.glide([b2.x + b2.width - 27, b2.y + b2.height / 2], 8) }; acts[f - 2] = s.down; acts[f] = s.up }
    acts[30] = async () => { const b2 = await obox(0); await s.glide([b2.x + b2.width - 27, b2.y + b2.height * 1.6], 16) };
    await s.run(181, acts);
    s.end();
    for (let i = 0; i < 200; i++) { await s.step(); if (await s.p.evaluate(() => !!document.querySelector('[data-testid=result-score]'))) break }
    await s.p.evaluate(() => { const c = document.getElementById('__cur'); if (c) c.style.display = 'none' });
    s.begin('qres', HI);
    await s.run(60);
    const qc = await s.p.evaluate(() => { const el = document.querySelector('#context [data-testid=quadrant-chart]'); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y + scrollY, r.width, r.height].map(Math.round) });
    // one eased move to the page's own quadrant map, frames 60 to 100, then a rest on it
    const yq = Math.round(qc[1] - 84);
    for (let i = 0; i < 40; i++) { await s.scrollTo(Math.round(yq * cosE((i + 1) / 40))); await s.frame() }
    await s.run(90);
    report.rects.qres = { score: await s.rect('[data-testid=result-score]'), qc: await s.rect('#context [data-testid=quadrant-chart]'), yq, you: await s.rect('[data-testid=you-dot]') };
    s.end(); await s.ctx.close();
  }

  // chart: every company as a dot; the pointer clicks a view on each bar line (frames 61, 121, 181, 241)
  if (want('chart')) {
    const s = await session(false, true);
    await s.p.goto(URL0 + '#/chart', { waitUntil: 'load' }); await s.settle(200, 20);
    await s.scrollTo(170); await s.settle(60, 15);
    await s.p.mouse.move(1900, 150); s.mx = 1900; s.my = 150;
    s.begin('chart', { x: 160, y: 0, width: 1600, height: 1080 });
    // clicks land on frames 61, 121 and 181 (bar lines in the film); the pointer starts outside the picture
    { const acts = {
      30: () => s.glide('[data-testid=layout-sector]', 27), 59: s.down, 61: s.up,
      69: () => s.park(1900, 150), 70: () => s.glide('[data-testid=layout-score]', 46), 119: s.down, 121: s.up,
      129: () => s.park(1900, 150), 130: () => s.glide('[data-testid=layout-map]', 46), 179: s.down, 181: s.up,
      186: () => s.glide([1900, 150], 30),
    }; s.fadeOut(acts, 61); s.fadeOut(acts, 121); s.fadeOut(acts, 181); await s.run(250, acts); }
    s.end(); await s.ctx.close();
  }
  await b.close();

  if (report.blurred) { for (const i of report.blurred.frames) execFileSync(FF, ['-y', '-loglevel', 'error', '-i', path.join(report.blurred.sub, i + '_0.jpg'), '-i', path.join(report.blurred.sub, i + '_1.jpg'), '-i', path.join(report.blurred.sub, i + '_2.jpg'), '-i', path.join(report.blurred.sub, i + '_3.jpg'), '-filter_complex', '[0:v][1:v][2:v][3:v]mix=inputs=4', '-frames:v', '1', '-q:v', '2', path.join(report.blurred.dir, String(i).padStart(5, '0') + '.jpg')]) }
  // assemble after the browser is closed, one ffmpeg at a time
  for (const [name, c] of Object.entries(report.clips)) execFileSync(FF, ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(c.dir, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-g', '6', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, 'v10_' + name + '.mp4')]);
  fs.writeFileSync(path.join(FR, 'report-' + (ONLY ? ONLY.join('-') : 'all') + '.json'), JSON.stringify(report, null, 1));
  for (const n in report.clips) { const { dir, ...r } = report.clips[n]; console.log('clip', n, JSON.stringify(r)) }
  const prev = fs.existsSync(path.join(FR, 'rects.json')) ? JSON.parse(fs.readFileSync(path.join(FR, 'rects.json'))) : {}; fs.writeFileSync(path.join(FR, 'rects.json'), JSON.stringify({ ...prev, ...report.rects }, null, 1));
  console.log('rects', JSON.stringify(report.rects));
})().catch(e => { console.error('FAILED', e.message.slice(0, 900)); process.exit(1) });

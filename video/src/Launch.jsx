import React from 'react';
import { AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import '@fontsource-variable/inter-tight';
import { FONT, BLUE, EASE } from './graphics/theme.js';
import { CUT, LOCK, HIT, DROP, VW, VH, FX, FY, PUSH, FORM, PN, PZ, MARK, CENTER, DOCK, DOCK_R, SNAP, cloudScale, build, makeHero, holdPush, camAt as camAtH } from './hero.js';
import T from './timing.json';
import DOTS from './dots.json';
import LOGO from './graphics/logo.json';
import LOGOPTS from './logopts.json';
import ENDPTS from './endpts.json';
import QPTS from './qpts.json';

// "You are one dot." One blue dot among the 5,947 is never lost: it leaves the logo, is found by the search,
// becomes the centre of the score ring, is located on the real map, becomes the form's radio, grows with the
// profit, closes the quiz ring, drops back into the index and lands last in the mark. Sections open and close as
// circles on that dot.
const SW = 1920, SH = 1080;
const MUTED = '#8d95a5';
// the site's heading face and settings (index.css: h1 is Inter Tight Variable, weight 500, cv11 and ss01 on)
const HFONT = "'Inter Tight Variable', 'Geist Variable', sans-serif";
const HFEAT = '"cv11", "ss01"';
if (typeof document !== 'undefined' && document.fonts) { const h = delayRender('Inter Tight'); document.fonts.load(`500 40px ${HFONT}`).then(() => document.fonts.ready).then(() => continueRender(h), () => continueRender(h)) }
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const lin = (f, a, b) => interpolate(f, [a, b], [0, 1], clamp);
const ez = (f, a, b) => EASE(lin(f, a, b));
const smooth = (f, a, b) => { const t = lin(f, a, b); return t * t * (3 - 2 * t) };
const HERO = makeHero(T); const K = HERO.K;
// frame-stepped 2x clips cover this part of the 1920x1080 page
const HI = [300, 0, 1400, 1080];
const WIDE = [160, 0, 1600, 1080];
const QCOL = ['#4d8dff', '#22a67a', '#d95926', '#6f7786'];

// one space for the whole film: the hero's light pillar, very dark, heavily blurred, moving slowly
const PillarBG = ({ from = 0 }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    <OffthreadVideo src={staticFile('bg.mp4')} startFrom={from} muted style={{ width: 1920, height: 1080 }} />
  </AbsoluteFill>
);

// camera: keys of [frame, cx, cy, w, kind, frames] in page pixels (hero.js)
const camAt = (keys, frame, vw = VW, vh = VH) => camAtH(keys, frame, vw, vh);

// Footage at natural speed, cropped onto the thing being talked about (the site's sticky navigation is always
// outside the crop). The picture grows by 3 percent over the shot, or by 2.5 percent over each of its holds, so it
// never rests.
// open / close: the plate is revealed from, or closes onto, a circle at that point (the hero dot).
// iris: the same, opening from the score ring. bleed: edge to edge with no plate, laid over the pillar backdrop
// (black is transparent) and lifted by `lit` so its dots match the film's own.
// holds: the plate's still passages (hero.js), each a slow push on its focal point; t0 is the film frame of frame 0.
// freezeAt: show this frame of the clip until it is reached (keeps a stray pointer out of the first frames).
const Shot = ({ clip, from = 0, cam, rect = HI, plate = null, bleed = false, iris = null, open = null, close = null, closeN = 12, still = null, band = 0, dur = 0, hold = 0, scale = null, lit = 1, holds = null, t0 = 0, freezeAt = 0, masks = null, holdReveal = false }) => {
  const frame = useCurrentFrame();
  const [px, py, pw, ph] = bleed ? [0, 0, SW, SH] : (plate || [FX, FY, VW, VH]);
  const { z, tx, ty } = camAt(cam, frame, pw, ph);
  const media = { position: 'absolute', left: rect[0], top: rect[1], width: rect[2], height: rect[3], display: 'block', filter: lit !== 1 ? `brightness(${lit})` : undefined };
  const hp = holds ? holdPush(holds, frame + t0) : null;
  const push = hp ? hp.s : scale !== null ? scale : (!dur ? 1 : 1 + PUSH * Math.min(1, frame / dur));
  const po = hp ? hp.o : [SW / 2, SH / 2];
  let clip0;
  if (iris && frame < 40) clip0 = `circle(${iris[2] + EASE(Math.min(1, frame / 28)) * 1800}px at ${iris[0]}px ${iris[1]}px)`;
  else if (close && frame > dur - closeN - 1) clip0 = `circle(${close[2] + (1 - smooth(frame, dur - closeN, dur - 1)) * 2300}px at ${close[0]}px ${close[1]}px)`;
  else if (open && frame < 13) clip0 = `circle(${open[2] + smooth(frame, 0, 12) * 2300}px at ${open[0]}px ${open[1]}px)`;
  // the page itself dissolves as a collapsing disc starts to cut the plate, so no cut line or lone row is left in it; on a held
  // reveal it comes in once the disc covers the whole plate, so no part words show in it
  const far = close ? Math.max(...[[px, py], [px + pw, py], [px, py + ph], [px + pw, py + ph]].map(([x, y]) => Math.hypot(x - close[0], y - close[1]))) : 0;
  let content = close && frame > dur - closeN - 1 ? lin(close[2] + (1 - smooth(frame, dur - closeN, dur - 1)) * 2300, 0.35 * far, 0.9 * far) : 1;
  if (holdReveal && iris) content *= lin(iris[2] + EASE(Math.min(1, frame / 28)) * 1800, 0.92 * pw, 0.92 * pw + 200);
  const video = <OffthreadVideo src={staticFile(clip + '.mp4')} startFrom={from} muted style={media} />;
  return (
    <AbsoluteFill style={clip0 ? { clipPath: clip0, opacity: iris && frame < 40 ? lin(frame, 0, 4) : 1 } : bleed ? { mixBlendMode: 'screen' } : undefined}>
      {iris || open || close ? <PillarBG from={0} /> : null}
      <div style={{ position: 'absolute', left: px, top: py, width: pw, height: ph, borderRadius: bleed ? 0 : 20, overflow: 'hidden', background: '#000', boxShadow: bleed ? 'none' : '0 0 0 1px rgba(255,255,255,0.08), 0 30px 90px rgba(0,0,0,0.55)' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${push})`, transformOrigin: `${po[0] - px}px ${po[1] - py}px`, opacity: content }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: SW, height: SH, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${z})` }}>
            {still ? <Img src={staticFile(still)} style={media} /> : freezeAt && frame < freezeAt ? <Freeze frame={freezeAt}>{video}</Freeze> : hold ? (frame < hold ? <Freeze frame={0}>{video}</Freeze> : <Sequence from={hold} layout="none">{video}</Sequence>) : video}
            {masks ? masks(frame).map(([x, y, w, h, a], i) => (a > 0 ? <div key={i} style={{ position: 'absolute', left: x, top: y, width: w, height: h, background: '#000', opacity: a }} /> : null)) : null}
          </div>
        </div>
        {band ? <div style={{ position: 'absolute', left: 0, top: 0, width: pw, height: band, background: '#000' }} /> : null}
        {/* the plate's foot: lines that reach its bottom edge dissolve (48 px fade) and are gone before the edge (30 px solid) */}
        {bleed ? null : <div style={{ position: 'absolute', left: 0, bottom: 0, width: pw, height: 78, background: 'linear-gradient(to bottom, rgba(0,0,0,0) 0px, #000 48px, #000 78px)' }} />}
      </div>
    </AbsoluteFill>
  );
};

// Headlines: the site's h1 style, one size, one margin, one baseline. Words rise from behind a clip edge with a
// 2-frame stagger (about 10 frames in all) and the line is gone by the cut frame.
const MARGIN = 130, TOP = 92, HSIZE = 84;
const Title = ({ lines, dur, out = 6, delay = 0 }) => {
  const frame = useCurrentFrame() - delay; const { fps } = useVideoConfig();
  let n = 0;
  return (
    <div style={{ position: 'absolute', left: MARGIN, top: TOP, fontFamily: HFONT, fontFeatureSettings: HFEAT, fontSize: HSIZE, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1.08, color: '#fff', whiteSpace: 'nowrap', WebkitFontSmoothing: 'antialiased', opacity: 1 - lin(frame + delay, dur - out, dur - 1) }}>
      {lines.map((line, li) => (
        <div key={li} style={{ display: 'flex' }}>
          {line.split(' ').map((w, i) => {
            const p = spring({ frame: frame - (n++) * 2, fps, config: { damping: 200, stiffness: 260 } });
            return (
              <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingBottom: '0.18em', marginBottom: '-0.18em', paddingRight: '0.05em', marginRight: '0.19em' }}>
                <span style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 108}%)` }}>{w}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const dotPath = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

// The hero dot: one layer above everything, one track for the whole film (hero.js). Flat blue, no glow. The thin
// white ring is the locator that finds it on the real maps.
const HeroDot = () => {
  const frame = useCurrentFrame(); const h = HERO.at(frame);
  const pulsing = h.pulse > 0 && h.pulse < 1;
  if (h.a <= 0 && h.la <= 0 && !pulsing && !(h.ex && h.ex.a > 0)) return null;
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
      {h.la > 0 ? <circle cx={h.x} cy={h.y} r={h.loc} fill="none" stroke="#fff" strokeWidth={2} opacity={h.la} /> : null}
      {pulsing ? <circle cx={h.x} cy={h.y} r={12 + 388 * EASE(h.pulse)} fill="none" stroke={BLUE} strokeWidth={3} opacity={(1 - h.pulse) * (1 - lin(12 + 388 * EASE(h.pulse), 230, 320))} /> : null}{/* the ripple is gone before it reaches the line of type under the mark */}
      {h.ex && h.ex.a > 0 ? <circle cx={h.ex.x} cy={h.ex.y} r={h.ex.r} fill={BLUE} fillOpacity={h.ex.fill} stroke={BLUE} strokeWidth={h.ex.w} opacity={h.ex.a} /> : null}
      {h.a > 0 && h.halo ? <circle cx={h.x} cy={h.y} r={h.r + 4} fill="#000" opacity={h.a} /> : null}
      {h.a > 0 ? <circle cx={h.x} cy={h.y} r={Math.max(0.5, h.r - 1.5 * h.stroke)} fill={BLUE} fillOpacity={h.fill} stroke={BLUE} strokeWidth={3 * h.stroke} opacity={h.a} /> : null}
    </svg>
  );
};

// The explorer chart is shown edge to edge in this framing; the dot graphics use the same framing so that the
// dots land exactly where the real chart draws them.
const CHART_CAM = [[0, ...T.chartCam]];
const PLOT = T.chartPlot; // page pixels of durability 0 and 100 (x) and opportunity 0 and 100 (y)
const CC = camAt(CHART_CAM, 0, SW, SH);
// every company but the hero's own: that one is drawn by HeroDot, never twice
const IDOTS = DOTS.slice(1).map(([o, dur], i) => {
  const px = PLOT.x0 + (PLOT.x1 - PLOT.x0) * (dur + (random('jx' + i) - 0.5) * 0.9) / 100;
  const py = PLOT.y0 + (PLOT.y1 - PLOT.y0) * (o + (random('jy' + i) - 0.5) * 0.9) / 100;
  const lp = LOGOPTS[Math.floor(random('lp' + i) * LOGOPTS.length)];
  const qp = QPTS[Math.floor(random('qp' + i) * QPTS.length)];
  return { x: CC.tx + px * CC.z, y: CC.ty + py * CC.z, lx: lp[0] + (random('lx' + i) - 0.5) * 3, ly: lp[1] + (random('ly' + i) - 0.5) * 3, qx: qp[0] + (random('qx' + i) - 0.5) * 4, qy: qp[1] + (random('qy' + i) - 0.5) * 4, delay: random('d' + i), q: dur >= 66 ? (o >= 52.5 ? 0 : 1) : o >= 52.5 ? 2 : 3 };
});
// The film's dots. They leave a source (the hero logo, or the dots of the result page's own map) and settle into
// the index map taking their group colour, then drift a pixel or two so the map is never frozen.
const DotField = ({ start, t0, spread, travel, colour, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const paths = ['', '', '', ''];
  for (let i = 0; i < IDOTS.length; i++) {
    const d = IDOTS[i];
    const e = EASE(Math.min(1, Math.max(0, (frame - t0 - d.delay * spread) / travel)));
    const ax = start === 'logo' ? d.lx : start === 'point' ? K.HP[0] : d.qx, ay = start === 'logo' ? d.ly : start === 'point' ? K.HP[1] : d.qy;
    const ph = d.delay * 6.283 + i; const dr = 1.5 * e;
    paths[d.q] += dotPath(ax + (d.x - ax) * e + Math.sin(frame * 0.07 + ph) * dr, ay + (d.y - ay) * e + Math.cos(frame * 0.055 + ph * 1.7) * dr, start === 'logo' ? 1.6 + 0.9 * e : 1.7 + 0.7 * e);
  }
  const c = lin(frame, colour[0], colour[1]);
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity }}>
      <path d={paths.join('')} fill={start === 'logo' ? '#fff' : '#9aa1ad'} opacity={1 - c} />
      {paths.map((p, i) => <path key={i} d={p} fill={QCOL[i]} opacity={c} />)}
    </svg>
  );
};

// 0.0 to 3.0 s: the pillar and the logo assembling, then the headline; the site navigation is left out
const Hero = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <OffthreadVideo src={staticFile('v7_hero.mp4')} startFrom={T.heroFrom} muted style={{ width: 1920, height: 1080, opacity: lin(frame, 0, 8) }} />
    </AbsoluteFill>
  );
};

// 3.0 to 11.0 s: the hero logo breaks into the 5,947 dots while the pillar blurs in place. The cloud pushes in 4
// percent on the blue dot, dims behind the search, and leaves when the ring draws.
const Cloud = () => {
  const frame = useCurrentFrame(); const D1 = CUT.search - CUT.dots, D = CUT.ring - CUT.dots;
  const b = smooth(frame, 0, 22);
  const s = cloudScale(frame + CUT.dots);
  const dim = 1 - 0.82 * smooth(frame, D1 - 4, D1 + 10);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: 1 - lin(frame, 30, 70) }}>
        <Img src={staticFile('hero_last.jpg')} style={{ width: 1920, height: 1080, filter: `blur(${b * 60}px) brightness(${1 - 0.7 * b})`, transform: `scale(${1 + 0.08 * b})` }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: `${CENTER[0]}px ${CENTER[1]}px` }}>
        <DotField start="logo" t0={2} spread={30} travel={54} colour={[50, 90]} opacity={lin(frame, 0, 4) * dim * (1 - lin(frame, D - 12, D - 1))} />
      </AbsoluteFill>
      <Sequence from={10} durationInFrames={D1 - 10}><Title lines={['5,947 investor-backed companies.', 'One is yours.']} dur={D1 - 10} out={8} /></Sequence>
    </AbsoluteFill>
  );
};

// 7.0 s: the app's search pill over the dimmed cloud. A name is typed, the button is pressed, and the button
// collapses onto the blue dot as one stroked rounded rectangle that becomes the score ring, formed on the drop.
const PILL = { x: 880, y: 640, w: 1120, h: 136, bw: 330, bh: 104 };
const BTN = { x: PILL.x + PILL.w / 2 - 16 - PILL.bw / 2, y: PILL.y };
const RES = T.resCam, RZ = VW / RES[2];
const RING = [K.RC[0], K.RC[1], K.RD];
const NAME = 'Planet DDS';
const SearchScene = () => {
  const frame = useCurrentFrame(); const D = CUT.ring - CUT.search;
  const inn = ez(frame, 0, 9);
  const typed = NAME.slice(0, Math.max(0, Math.min(NAME.length, Math.floor((frame - 30) / 5))));
  const press = lin(frame, D - 30, D - 20);
  const M0 = D - 19; const m = smooth(frame, M0, D - 4);
  const gone = lin(frame, M0, M0 + 3);
  const RD = SNAP, sw = 1.5 + 2.5 * m; // SNAP: the small circle the ring snaps open from
  const w = PILL.bw + (RD + sw - PILL.bw) * m, h = PILL.bh + (RD + sw - PILL.bh) * m;
  const cx = BTN.x + (RING[0] - BTN.x) * m, cy = BTN.y + (RING[1] - BTN.y) * m;
  const sc = 1 - 0.05 * Math.sin(Math.PI * press);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: PILL.x - PILL.w / 2, top: PILL.y - PILL.h / 2, width: PILL.w, height: PILL.h, boxSizing: 'border-box', borderRadius: PILL.h / 2, border: '2px solid rgba(255,255,255,0.16)', background: 'rgba(0,0,0,0.72)', opacity: inn * (1 - lin(frame, M0, M0 + 4)) }} />
      <div style={{ position: 'absolute', left: PILL.x - PILL.w / 2 + 48, top: PILL.y - PILL.h / 2, height: PILL.h, display: 'flex', alignItems: 'center', opacity: inn * (1 - gone) }}>
        <svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke="#aab1bf" strokeWidth={2} strokeLinecap="round"><circle cx={11} cy={11} r={7} /><path d="M20 20l-3.6-3.6" /></svg>
        <div style={{ marginLeft: 26, fontSize: 44, letterSpacing: '-0.01em', color: typed ? '#fff' : '#aab1bf', display: 'flex', alignItems: 'center' }}>
          {typed || 'Your company name'}
          {typed ? <span style={{ width: 3, height: 50, marginLeft: 4, background: '#fff', opacity: Math.floor(frame / 15) % 2 ? 0.2 : 1 }} /> : null}
        </div>
      </div>
      <div style={{ position: 'absolute', left: cx - w / 2, top: cy - h / 2, width: w, height: h, boxSizing: 'border-box', borderRadius: h / 2, background: `rgba(255,255,255,${1 - gone})`, border: `${sw}px solid #fff`, opacity: inn, transform: `scale(${sc})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontSize: 34, fontWeight: 500, whiteSpace: 'nowrap' }}>
        <span style={{ opacity: 1 - gone }}>See your score</span>
      </div>
      <Title lines={['Find yours.']} dur={M0 + 2} out={8} />
    </AbsoluteFill>
  );
};

// 11.0 s, on the drop: the ring is whole, the dot at its centre opens into the number, the score counts. Ring,
// number and label are registered to the result page (measured box, face, size and spacing) so the iris that
// follows reads as one object.
const resView = (px, py) => [FX + (px - (RES[0] - RES[2] / 2)) * RZ, FY + (py - Math.max(0, RES[1] - RES[2] * VH / VW / 2)) * RZ];
const RN = T.ringNum, RL = T.ringLabel;
const RingScene = () => {
  const frame = useCurrentFrame();
  const p = ez(frame + 3, 0, 54); const shown = 83.1 * p; const circ = 2 * Math.PI * 45;
  const snap = SNAP / (RING[2] * 0.95) + (1 - SNAP / (RING[2] * 0.95)) * ez(frame, 0, 4);
  const [nx, ny] = resView(RN.x, RN.y), [lx, ly] = resView(RL.x, RL.y);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <svg viewBox="0 0 100 100" width={RING[2]} height={RING[2]} style={{ position: 'absolute', left: RING[0] - RING[2] / 2, top: RING[1] - RING[2] / 2, transform: `rotate(-90deg) scale(${snap})` }}>
        <circle cx={50} cy={50} r={45} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={5} />
        {frame < 1 ? <circle cx={50} cy={50} r={45} fill="none" stroke="#fff" strokeWidth={5} /> : null}
        <circle cx={50} cy={50} r={45} fill="none" stroke={BLUE} strokeWidth={5} strokeLinecap="round" strokeDasharray={`${(shown / 100) * circ} ${circ}`} opacity={frame >= 1 ? 1 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: nx, top: ny, width: RN.w * RZ, height: RN.h * RZ, lineHeight: `${RN.h * RZ}px`, textAlign: 'center', color: '#fff', fontFamily: HFONT, fontFeatureSettings: HFEAT, fontSize: RN.fs * RZ, fontWeight: 500, letterSpacing: `${RN.ls * RZ}px`, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', opacity: frame >= 1 ? 1 : 0 }}>{shown.toFixed(1)}</div>
      <div style={{ position: 'absolute', left: lx, top: ly, width: RL.w * RZ, height: RL.h * RZ, lineHeight: `${RL.h * RZ}px`, textAlign: 'center', color: 'rgb(141, 149, 165)', fontSize: RL.fs * RZ, whiteSpace: 'nowrap', opacity: lin(frame, 1, 5) }}>AI score, out of 100</div>
    </AbsoluteFill>
  );
};

// 27.0 s: the result page has closed onto the dot; it empties and becomes the radio of the form's first choice.
// The three things the lookalike form asks for, in the app's field style; its button is pressed on the cut.
const Field = ({ label, x, w, pre, value, post, active }) => (
  <div style={{ position: 'absolute', left: x, top: 386, width: w }}>
    <div style={{ fontSize: 26, color: MUTED, marginBottom: 14 }}>{label}</div>
    <div style={{ height: 96, boxSizing: 'border-box', borderRadius: 18, border: `2px solid ${active ? BLUE : 'rgba(255,255,255,0.14)'}`, background: '#0a0b0d', display: 'flex', alignItems: 'center', padding: '0 28px', fontSize: 44, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>
      {pre ? <span style={{ color: MUTED, marginRight: 14 }}>{pre}</span> : null}
      <span>{value}</span>
      {active ? <span style={{ width: 3, height: 48, marginLeft: 3, background: '#fff' }} /> : null}
      <span style={{ marginLeft: 'auto', color: MUTED, fontSize: 30 }}>{post}</span>
    </div>
  </div>
);
const KINDS = [['Field services', '3 public companies scored'], ['Industrial distribution', '4 public companies scored'], ['Construction', '5 public companies scored'], ['Something else', 'No public comparables yet']];
const InputsScene = () => {
  const frame = useCurrentFrame() - 2; const D = CUT.like - CUT.inputs;
  const sel = frame >= 22;
  const rev = '40'.slice(0, Math.max(0, Math.min(2, Math.floor((frame - 44) / 6) + 1)));
  const head = '220'.slice(0, Math.max(0, Math.min(3, Math.floor((frame - 66) / 6) + 1)));
  const ready = lin(frame, 84, 90); const press = lin(frame, D - 16, D - 5);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: '#fff' }}>
      <div style={{ position: 'absolute', left: 960 - FORM.w * FORM.s / 2, top: FORM.top, width: FORM.w, height: 620, transform: `scale(${FORM.s})`, transformOrigin: '0 0', opacity: ez(frame, 2, 12) }}>
        <div style={{ position: 'absolute', left: 0, top: 0, fontSize: 30 }}>What kind of business is it?</div>
        {KINDS.map(([name, sub], i) => {
          const on = i === 0 && sel;
          return (
            <div key={i} style={{ position: 'absolute', left: (i % 2) * 560, top: 62 + Math.floor(i / 2) * 142, width: 536, height: 122, boxSizing: 'border-box', borderRadius: 18, border: `2px solid ${on ? BLUE : 'rgba(255,255,255,0.12)'}`, background: on ? 'rgba(77,141,255,0.12)' : '#0a0b0d', padding: '26px 30px' }}>
              <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: '-0.01em' }}>{name}</div>
              <div style={{ fontSize: 22, color: MUTED, marginTop: 8 }}>{sub}</div>
              <div style={{ position: 'absolute', right: 28, top: 46, width: 26, height: 26, borderRadius: 13, boxSizing: 'border-box', border: `2px solid ${on ? BLUE : 'rgba(255,255,255,0.2)'}`, background: 'transparent', boxShadow: 'none' }} />
            </div>
          );
        })}
        <Field label="Annual revenue" x={0} w={536} pre="$" value={rev} post="M" active={frame >= 40 && frame < 62} />
        <Field label="Headcount" x={560} w={536} value={head} post="people" active={frame >= 62 && frame < 86} />
      </div>
      <div style={{ position: 'absolute', left: 960 - FORM.w * FORM.s / 2, top: FORM.top + 546 * FORM.s, height: 84, padding: '0 40px', borderRadius: 42, background: `rgba(255,255,255,${0.35 + 0.65 * ready})`, color: '#000', fontSize: 32, fontWeight: 500, display: 'flex', alignItems: 'center', opacity: ez(frame, 2, 12), transform: `scale(${1 - 0.06 * Math.sin(Math.PI * press)})` }}>Show companies like mine</div>
      <Title lines={['Not listed? See companies like yours.']} dur={D + 2} delay={4} />
    </AbsoluteFill>
  );
};

// 41.0 s: the estimate as one large figure, the dot beside it growing as it counts. The figure ends exactly where
// the same figure sits in the footage that follows (the plate starts scaled and placed so the two overlap).
const UT = T.upliftText; // page rectangle of the "$565K" text in the estimator, and its type
// the calculator page above its two cards (the tail of its intro paragraph), in page pixels: kept black so the
// zoomed-in arrival on the kick never shows half-cut lines
// the result pages' sticky header strip (page y under 64), which the map holds' lower framing would otherwise show
const HEADER_MASK = () => [[0, 0, SW, 64, 1]];
// the result page: on the opportunity hold (clip frames 256 to 345) its footnote would sit half under the plate's
// bottom edge, so the page below the last rating's caption is kept black for that rest (it comes and goes under the whips)
const RESULT_MASKS = f => [[0, 0, SW, 64, 1], [0, 593, SW, SH - 593, lin(f, 250, 256) * (1 - lin(f, 345, 351))]];
const PROFIT_TOP = (() => { const c = camAt(K.PROFIT_KEYS, 999); return (34 - c.ty) / c.z - 4 })();
// and the left card, half cut by the plate edge while the plate is still zoomed on the figure, comes in once it is whole
const PROFIT_MASKS = f => [[0, 0, SW, PROFIT_TOP, 1], [0, 0, K.GPAGE[0], SH, 1 - lin(f, 8, 13)]];
const money = x => (x >= 1e6 ? `$${(x / 1e6).toFixed(1)}M` : x >= 1e3 ? `$${Math.round(x / 1e3)}K` : `$${Math.round(x)}`);
const ProfitTitle = () => {
  const frame = useCurrentFrame() - 11; const D = CUT.profit - CUT.profitTitle;
  const v = 565000 * (0.02 + 0.98 * build((frame - 8) / (D - 10)));
  const a = ez(frame, 0, 8); const out = 1 - lin(frame, D - 5, D - 1);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: '#fff' }}>
      <div style={{ position: 'absolute', left: PN.x - 150, top: PN.y - 118, width: 900, height: UT.h * PZ + 250, boxSizing: 'border-box', borderRadius: 34, border: '2px solid rgba(255,255,255,0.1)', background: '#0a0b0d', opacity: a * out }} />
      <div style={{ position: 'absolute', left: PN.x, top: PN.y - 70, fontSize: 30, fontWeight: 500, opacity: a * out }}>Year-one EBITDA uplift</div>
      <div style={{ position: 'absolute', left: PN.x, top: PN.y, height: UT.h * PZ, lineHeight: `${UT.h * PZ}px`, fontSize: UT.fs * PZ, fontWeight: UT.fw, letterSpacing: `${UT.ls * PZ}px`, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', opacity: a }}>{money(v)}</div>
      <div style={{ position: 'absolute', left: PN.x, top: PN.y + UT.h * PZ + 34, fontSize: 28, color: MUTED, opacity: lin(frame, 60, 72) * out }}>Illustrative estimate. 6% on current EBITDA of $9.0M.</div>
      <Title lines={['See what AI could add to profit.']} dur={D + 11} delay={13} />
    </AbsoluteFill>
  );
};

// 51.0 to 59.0 s: a ring in nine segments around the hollow dot. One segment fills with each answer, on every
// beat through the breakdown; the ninth closes it on the returning kick and the dot fills.
const QRD = 260 * RZ; // the same box as the score ring on the result page that follows
const QuizRing = () => {
  const frame = useCurrentFrame(); const q = frame - (CUT.quiz - CUT.nine) - 11; // frames into the quiz take
  const r = 45, circ = 2 * Math.PI * r, gap = 2.2, seg = circ / 9 - gap;
  const k = q - 180; // frames after the ring closes
  const frac = K.qFrac(frame + CUT.nine - 11); // ring and number count up together from the dot (hero.js)
  const sw = 5 * (1 + 0.35 * Math.sin(Math.PI * lin(k, 0, 7)));
  const nx = K.QC[0] + (RN.x - T.ring[0]) * RZ, ny = K.QC[1] + (RN.y - T.ring[1]) * RZ, lx = K.QC[0] + (RL.x - T.ring[0]) * RZ, ly = K.QC[1] + (RL.y - T.ring[1]) * RZ;
  return (
    <AbsoluteFill style={{ opacity: ez(frame, 4, 14) * (1 - lin(k, 44, 50)), fontFamily: FONT }}>
      <svg viewBox="0 0 100 100" width={QRD} height={QRD} style={{ position: 'absolute', left: K.QC[0] - QRD / 2, top: K.QC[1] - QRD / 2, transform: 'rotate(-90deg)' }}>
        {k >= 0 ? <circle cx={50} cy={50} r={49.6} fill="#000" /> : null}
        {k >= 0 ? <circle cx={50} cy={50} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={5} /> : null}
        {k >= 0 ? <circle cx={50} cy={50} r={r} fill="none" stroke={BLUE} strokeWidth={sw} strokeLinecap="round" strokeDasharray={`${frac * circ} ${circ}`} /> : Array.from({ length: 9 }, (_, i) => {
          const on = i === 8 ? lin(q, 173, 178) : lin(q, 59 + 15 * i, 62 + 15 * i); // the ninth closes on the cut
          return (
            <g key={i}>
              <circle cx={50} cy={50} r={r} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={5} strokeDasharray={`${seg} ${circ - seg}`} strokeDashoffset={-(i * (seg + gap) + gap / 2)} />
              <circle cx={50} cy={50} r={r} fill="none" stroke={BLUE} strokeWidth={5} strokeDasharray={`${seg * on} ${circ - seg * on}`} strokeDashoffset={-(i * (seg + gap) + gap / 2)} opacity={on > 0 ? 1 : 0} />
            </g>
          );
        })}
      </svg>
      {k >= 0 ? <div style={{ position: 'absolute', left: nx, top: ny, width: RN.w * RZ, height: RN.h * RZ, lineHeight: `${RN.h * RZ}px`, textAlign: 'center', color: '#fff', fontFamily: HFONT, fontFeatureSettings: HFEAT, fontSize: RN.fs * RZ, fontWeight: 500, letterSpacing: `${RN.ls * RZ}px`, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', opacity: lin(k, 6, 12) }}>{(100 * frac).toFixed(1)}</div> : null}
      {k >= 0 ? <div style={{ position: 'absolute', left: lx, top: ly, width: RL.w * RZ, height: RL.h * RZ, lineHeight: `${RL.h * RZ}px`, textAlign: 'center', color: 'rgb(141, 149, 165)', fontSize: RL.fs * RZ, whiteSpace: 'nowrap', opacity: lin(k, 8, 14) }}>AI score, out of 100</div> : null}
    </AbsoluteFill>
  );
};
const QuizIntro = () => {
  const D = CUT.quiz - CUT.nine;
  return <AbsoluteFill><Title lines={['Or answer nine questions.']} dur={D + 11} delay={13} /></AbsoluteFill>;
};
const QPLATE = [80, 110, 1200, 860];

// 63.0 s: the result page's own map stays; the page around it fades and its dots spread into the whole index, in
// exactly the framing of the chart that follows. The real chart then comes up under the dots.
const QCAM = T.resCam;
const CHART_LIT = 1.45; // lifts the real chart's dots to the brightness of the film's own
const IndexScene = () => {
  const frame = useCurrentFrame(); const D = CUT.chart - CUT.index;
  const foot = lin(frame, D - 12, D - 8); // a 4-frame hand-over, so the two dot grids never show together for long
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: foot, mixBlendMode: 'screen' }}><Shot bleed band={44} still="chart_first.jpg" rect={WIDE} cam={CHART_CAM} lit={CHART_LIT} /></AbsoluteFill>
      <DotField start="point" t0={14} spread={30} travel={50} colour={[40, 80]} opacity={smooth(frame, 0, 6) * (1 - lin(frame, D - 10, D - 6))} />
      <Sequence from={12}><Title lines={['The whole index, open to explore.']} dur={D - 40} /></Sequence>
    </AbsoluteFill>
  );
};

// 77.0 s: the chart on screen becomes the mark. The particles start on the dots of the last chart frame, the
// frame and its labels fade away under them, and they travel straight to the logo. The blue dot goes last and
// lands as the top star on the final hit.
const MARK_S = MARK.w / 1000;
const PAL = ['#4d8dff', '#22a67a', '#d95926', '#6f7786'];
const EndScene = () => {
  const frame = useCurrentFrame(); const D = CUT.total - CUT.end; const L = LOCK - CUT.end;
  const targets = React.useMemo(() => {
    if (typeof document === 'undefined') return [];
    const ctx = document.createElement('canvas').getContext('2d'); const paths = Object.values(LOGO).map(d => new Path2D(d));
    const out = []; let k = 0;
    while (out.length < ENDPTS.length && k < 900000) { const x = random('mx' + k) * 1000, y = random('my' + k) * 770; k++; if (paths.some(p => ctx.isPointInPath(p, x, y))) out.push([MARK.x + x * MARK_S, MARK.y + y * MARK_S]) }
    // pair by horizontal order so particles keep their left to right order and paths do not cross the frame
    const order = ENDPTS.map((p, i) => i).sort((a, b) => ENDPTS[a][0] - ENDPTS[b][0]); const ts = out.sort((a, b) => a[0] - b[0]); const res = [];
    order.forEach((pi, j) => { res[pi] = ts[j] || ts[ts.length - 1] });
    return res;
  }, []);
  const paths = PAL.map(() => '');
  if (targets.length) ENDPTS.forEach(([x0, y0, c], i) => {
    const e = EASE(Math.min(1, Math.max(0, (frame - 4 - (x0 / 1920) * 8) / (L - 18))));
    const [x1, y1] = targets[i];
    paths[c] += dotPath(x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, 2.2 - 0.5 * e);
  });
  const white = lin(frame, L - 24, L - 8), solid = lin(frame, L - 3, L + 1); const hit = frame >= L + 1;
  const punch = 1 + 0.06 * Math.sin(Math.PI * lin(frame, L + 1, L + 11)); // the whole mark kicks on the final hit
  const hand = smooth(frame, 0, 8);
  const fade = lin(frame, D - 15, D - 3);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: '#fff' }}>
      <AbsoluteFill style={{ opacity: 1 - hand, mixBlendMode: 'screen' }}><Shot bleed band={44} still="chart_last.jpg" rect={WIDE} cam={CHART_CAM} scale={1 + PUSH} lit={CHART_LIT} /></AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: hand * (1 - solid) }}>
        {paths.map((p, i) => <path key={i} d={p} fill={PAL[i]} opacity={1 - white} />)}
        <path d={paths.join('')} fill="#fff" opacity={white} />
      </svg>
      <svg viewBox="0 0 1000 770" width={MARK.w} height={MARK.w * 0.77} style={{ position: 'absolute', left: MARK.x, top: MARK.y, opacity: solid, transform: `scale(${punch})`, transformOrigin: '50% 50%' }}>
        {/* the star the dot became stays blue */}
        {/* a 3-frame bloom on the star as it turns blue: a blurred copy that is gone by the fourth frame */}
        <defs><filter id="bloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="30" /></filter></defs>
        {frame >= L + 1 && frame < L + 4 ? <path d={LOGO.top} fill={BLUE} filter="url(#bloom)" opacity={0.8 * (1 - lin(frame, L + 1, L + 4))} /> : null}
        <g>{Object.entries(LOGO).map(([name, d]) => <path key={name} d={d} fill={hit && name === 'top' ? BLUE : '#fff'} />)}</g>
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 618, textAlign: 'center', fontSize: 96, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1, fontFamily: HFONT, fontFeatureSettings: HFEAT, opacity: lin(frame, L, L + 2), transform: `translateY(${(1 - ez(frame, L + 1, L + 8)) * 14}px)` }}>Talk to Ciridae.</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 762, textAlign: 'center', fontSize: 52, fontWeight: 500, letterSpacing: '-0.02em', color: 'rgba(255,255,255,0.6)', opacity: lin(frame, L + 9, L + 15) }}>ai-index-concept.vercel.app</div>
      <AbsoluteFill style={{ background: '#000', opacity: fade }} />
    </AbsoluteFill>
  );
};

// 2 percent monochrome grain on the backdrop only, so its soft gradients do not band
const Grain = () => {
  const frame = useCurrentFrame();
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0, opacity: 0.3, mixBlendMode: 'overlay' }}>
      <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed={frame % 61} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="1920" height="1080" filter="url(#grain)" />
    </svg>
  );
};

const S = ({ from, to, lead = 0, extra = 0, children }) => <Sequence from={from - lead} durationInFrames={to - from + lead + extra}>{children}</Sequence>;
const d = (a, b) => CUT[b] - CUT[a];
const dotR = r => r + 2;

export const TOTAL = CUT.total;
export const Launch = () => {
  const frame = useCurrentFrame();
  const punch = 1 + 0.03 * Math.sin(Math.PI * lin(frame, DROP - 1, DROP + 14));
  // the backdrop lifts 25 percent on the final hit and settles over 8 frames
  const lift = frame >= HIT ? 1 + 0.25 * (1 - smooth(frame, HIT, HIT + 8)) : 1;
  return (
  <AbsoluteFill style={{ background: '#000' }}>
    <Audio src={staticFile('haul_end.m4a')} />
    <AbsoluteFill style={{ transform: `scale(${punch})` }}>
    <AbsoluteFill style={{ filter: lift > 1.001 ? `brightness(${lift})` : undefined }}><PillarBG from={0} /></AbsoluteFill>
    <Grain />
    <S from={0} to={CUT.dots}><Hero /></S>
    <S from={CUT.dots} to={CUT.ring}><Cloud /></S>
    <S from={CUT.search} to={CUT.ring}><SearchScene /></S>
    {/* the ring stays underneath while the iris opens */}
    <S from={CUT.ring} to={CUT.result} extra={30}><RingScene /></S>
    {/* the result page: a hold on the score, three eased steps (durability, opportunity, the map), and there the
        locator finds the dot; the page then closes onto it */}
    <S from={CUT.result} to={CUT.inputs}><Shot clip="v9_scroll" masks={RESULT_MASKS} cam={[[0, ...RES], [345, RES[0], RES[1] - K.MAP_DROP / RZ, RES[2], 'smooth', 15]]} iris={[RING[0], RING[1], RING[2] * 0.425]} close={[K.mapEnd[0], K.mapEnd[1], dotR(K.dotR)]} dur={d('result', 'inputs')} holds={K.HOLDS.result} t0={CUT.result} /></S>
    <S from={CUT.inputs} to={CUT.like} lead={2} extra={13}><InputsScene /></S>
    {/* companies like yours: the real result opens out of the radio, one scroll to the three matched companies, a
        push onto the full rows, the pointer visits each; the page closes onto the centre of the quiz ring */}
    <S from={CUT.like} to={CUT.nine}><Shot clip="v10_match" open={[K.RADIO[0], K.RADIO[1], 14]} cam={[[0, ...T.likeCam], [121, ...T.rowsCam, 'smooth', 28]]} close={[K.likeEnd[0], K.likeEnd[1], 9]} dur={d('like', 'nine')} holds={K.HOLDS.like} t0={CUT.like} /></S>
    <S from={CUT.nine} to={CUT.quiz} lead={11}><QuizIntro /></S>
    {/* all nine questions in one take beside the ring, an answer on every beat; the ring closes on the bar line */}
    <S from={CUT.quiz} to={CUT.qres}><Shot clip="v10_quiz" plate={QPLATE} open={[K.QC[0], K.QC[1], 14]} cam={[[0, T.quizCam[0], T.quizCam[1], T.quizCam[2] / 0.93]]} close={[K.QC[0], K.QC[1], 0]} closeN={6} dur={d('quiz', 'qres')} /></S>
    {/* the self-assessed result: its ring, one move to its own map, the locator finds the dot, the page closes onto it */}
    <S from={CUT.qres} to={CUT.profitTitle}><Shot clip="v10_qres" masks={HEADER_MASK} cam={[[0, ...QCAM], [60, QCAM[0], QCAM[1] - K.MAP_DROP / RZ, QCAM[2], 'smooth', 40]]} iris={[K.QC[0], K.QC[1], QRD * 0.425]} holdReveal close={[K.youEnd[0], K.youEnd[1], dotR(K.dotR)]} dur={d('qres', 'profitTitle')} holds={K.HOLDS.qres} t0={CUT.qres} /></S>
    {/* the ring sits above the quiz plate and the result plate: it closes, pulses and becomes the result ring */}
    <S from={CUT.nine} to={CUT.qres} lead={11} extra={52}><QuizRing /></S>
    {/* the profit count builds through the breakdown; the figure lands on the same figure in the product on the
        returning kick, the plate eases back to the two cards and a tab opens on each bar line */}
    <S from={CUT.profitTitle} to={CUT.profit} lead={11}><ProfitTitle /></S>
    <S from={CUT.profit} to={CUT.index}><Shot clip="v10_profit" cam={K.PROFIT_KEYS} masks={PROFIT_MASKS} close={[K.profitEnd[0], K.profitEnd[1], 13]} dur={d('profit', 'index')} holds={K.HOLDS.profit} t0={CUT.profit} /></S>
    <S from={CUT.index} to={CUT.chart}><IndexScene /></S>
    {/* the explorer, edge to edge over the backdrop; the pointer comes in to click a view on each bar line */}
    <S from={CUT.chart} to={CUT.end}><Shot bleed band={44} clip="v10_chart" from={1} rect={WIDE} cam={CHART_CAM} dur={d('chart', 'end')} lit={CHART_LIT} /></S>
    <S from={CUT.end} to={CUT.total}><EndScene /></S>
    <HeroDot />
    </AbsoluteFill>
  </AbsoluteFill>
  );
};

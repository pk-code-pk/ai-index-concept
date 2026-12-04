// The film's timing grid, framings and the hero dot's track. Pure functions of the measured values in timing.json,
// so the same code drives the film and the continuity check (node hero-check.mjs).
export const FPS = 30, SW = 1920, SH = 1080;
// footage plate: a plain rounded rectangle, no window chrome
export const VW = 1728, VH = 972, FX = (SW - VW) / 2, FY = (SH - VH) / 2;

// Music grid, measured on the delivered audio (sub-bass onsets, comb fit over 11 to 76 s): kicks every 0.5000 s
// (120.00 bpm), the drop's first kick at 11.0 s, the kick returning at 59.0 s, the final hit at 78.5 s.
// Every scene boundary is one frame ahead of a bar line (4 beats).
export const BEAT = 0.5 * FPS, KICK0 = 11.0 * FPS;
export const bar = n => Math.round(KICK0 + 4 * n * BEAT) - 1;
export const beat = k => Math.round(KICK0 + k * BEAT) - 1;
export const CUT = {
  dots: bar(-4), search: bar(-2), ring: bar(0), result: bar(1), inputs: bar(9), like: bar(11), nine: bar(15), quiz: bar(16),
  qres: bar(19), profitTitle: bar(22), profit: bar(24), index: bar(27), chart: bar(29), end: bar(33), total: 2496,
};
export const LOCK = beat(135); // one frame ahead of the final hit
export const HIT = LOCK + 1; // the final hit, 78.5 s
export const DROP = CUT.ring + 1; // the drop, 11.0 s

import { Easing } from 'remotion';
const cl = t => Math.min(1, Math.max(0, t));
export const lin = (f, a, b) => cl((f - a) / (b - a));
export const smooth = (f, a, b) => { const t = lin(f, a, b); return t * t * (3 - 2 * t) };
export const eout = t => 1 - Math.pow(1 - cl(t), 4);
// the profit count and the dot beside it build through the breakdown and land on the returning kick
export const build = t => Math.pow(cl(t), 1.7);
// critically damped (a spring with damping 200 settles like this): quick, then eases in, never past the mark
const spring6 = u => { const k = 6, e = x => 1 - (1 + k * x) * Math.exp(-k * x); return e(cl(u)) / e(1) };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

// camera: keys of [frame, cx, cy, w, kind, frames] in page pixels; kind is 'ease' (settles) or 'smooth' (in and out)
export const camAt = (keys, frame, vw, vh) => {
  let [, cx, cy, w] = keys[0];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; const u = Math.min(1, Math.max(0, (frame - k[0]) / (k[5] || 24)));
    const p = k[4] === 'smooth' ? u * u * (3 - 2 * u) : EASE(u);
    cx += (k[1] - cx) * p; cy += (k[2] - cy) * p; w += (k[3] - w) * p;
  }
  const z = vw / w;
  const tx = Math.min(0, Math.max(vw - SW * z, vw / 2 - cx * z));
  const ty = Math.min(0, Math.max(vh - SH * z, vh / 2 - cy * z));
  return { z, tx, ty };
};

// plates grow by this much over their time on screen, so nothing ever rests
export const PUSH = 0.03;
export const pushAt = (f, dur) => 1 + PUSH * cl(f / dur);
const tracked = (p, f, dur) => { const s = pushAt(f, dur); return [SW / 2 + (p[0] - SW / 2) * s, SH / 2 + (p[1] - SH / 2) * s] };
// Plate holds: [first frame, last frame, origin x, origin y] in film frames. Over each hold the plate grows 1.00 to
// 1.025 about its focal point, then eases back to 1 under the whip that follows, before the next hold begins.
export const HOLD_PUSH = 0.025;
export const holdPush = (holds, f) => {
  let s = 1, o = [SW / 2, SH / 2];
  for (let i = 0; i < holds.length; i++) {
    const [a, b, ox, oy] = holds[i]; const next = i + 1 < holds.length ? holds[i + 1][0] : Infinity;
    if (f >= a && f < next) { o = [ox, oy]; s = f <= b ? 1 + HOLD_PUSH * lin(f, a, b) : 1 + HOLD_PUSH * (1 - smooth(f, b, Math.min(next, b + 15))) }
  }
  return { s, o };
};
const pushed = (p, holds, f) => { const { s, o } = holdPush(holds, f); return [o[0] + (p[0] - o[0]) * s, o[1] + (p[1] - o[1]) * s] };

// graphic layout shared with the scenes
export const FORM = { w: 1096, s: 1.2, top: 254 };
export const PN = { x: 700, y: 520 }, PZ = 2.5; // where the profit figure's text box starts on screen, and the match zoom
export const MARK = { w: 440, x: 960 - 220, y: 190 };
export const CENTER = [960, 600]; // where the dot is introduced, and the point the opening pushes toward
export const cloudScale = f => 1 + 0.04 * smooth(f, CUT.dots + 46, CUT.search);
export const DOCK = [FX + VW - 32, FY + 24]; // while a page is up and the dot has no job on it, it waits just inside the plate's top right corner
export const DOCK_R = 11;

export const SNAP = 46; // the small circle the score ring snaps open from
export const makeHero = T => {
  const view = cam => { const z = VW / cam[2]; const left = cam[0] - cam[2] / 2, top = Math.max(0, cam[1] - cam[2] * VH / VW / 2); return (px, py) => [FX + (px - left) * z, FY + (py - top) * z] };
  const res = view(T.resCam), rz = VW / T.resCam[2];
  // the explorer chart is edge to edge in this framing
  const cz = SW / T.chartCam[2], ctx = SW / 2 - T.chartCam[0] * cz, cty = SH / 2 - T.chartCam[1] * cz;
  const P = T.chartPlot, UT = T.upliftText;
  const K = {
    LOGO: [960, 440], // the top star of the hero logo
    HP: [ctx + (P.x0 + (P.x1 - P.x0) * 0.92) * cz, cty + (P.y0 + (P.y1 - P.y0) * 0.75) * cz], // Planet DDS on the explorer map: durability 92, opportunity 75
    RC: res(...T.ring), RD: 260 * rz, // the score ring on the result page
    MAP: res(...T.mapDot), // the site's own blue dot on the result page's map
    RADIO: [960 - FORM.w * FORM.s / 2 + 495 * FORM.s, FORM.top + 121 * FORM.s], // the radio of the chosen kind of business
    PDOT: [PN.x - 78, PN.y + UT.h * PZ / 2], // beside the profit figure
    QC: res(...T.qRing), // the score ring on the self-assessed result page, and so the quiz ring
    YOU: res(...T.youDot), // the site's own blue dot on that page's map
    STAR: [MARK.x + 500.9 * MARK.w / 1000, MARK.y + 195.3 * MARK.w / 1000], // the top star of the end mark
    dotR: 6.5 * rz,
  };
  K.RTOP = [K.RC[0], K.RC[1] - K.RD * 0.45]; // where the score arc starts
  const R = K.RD * 0.45, RW = K.RD * 0.05; // score ring radius and stroke on screen
  // the calculator: the plate starts on the matched figure and eases back to the two cards
  const M_TX = PN.x - FX - UT.x * PZ, M_TY = PN.y - FY - UT.y * PZ;
  K.MATCH_CAM = [(VW / 2 - M_TX) / PZ, (VH / 2 - M_TY) / PZ, VW / PZ];
  K.PROFIT_KEYS = [[0, ...K.MATCH_CAM], [0, ...T.profitCam, 'ease', 20]];
  const Q = CUT.qres, PT = CUT.profitTitle, CH = CUT.chart;
  // the two map holds show their chart 40 px lower in the plate (the camera moves under the scroll that reaches it)
  K.MAP_DROP = 40;
  const MAPS = [K.MAP[0], K.MAP[1] + K.MAP_DROP], YOUS = [K.YOU[0], K.YOU[1] + K.MAP_DROP];
  // where each plate holds still, and the point it pushes in on. The rating holds push about x 700 so the left gutter,
  // where the dot steps down the rows, keeps its width.
  K.HOLDS = {
    result: [[CUT.result + 30, 509, 700, 540], [524, 629, 700, 540], [643, 734, 700, 540], [749, CUT.inputs, ...MAPS]],
    like: [[CUT.like + 12, 1045, SW / 2, SH / 2]],
    qres: [[1583, PT, ...YOUS]],
    profit: [[CUT.profit + 20, CUT.index, SW / 2, SH / 2]],
  };
  const H = K.HOLDS;
  const val = (v, f) => (typeof v === 'function' ? v(f) : v);
  // a route through fixed waypoints (or places that are functions of the frame), walked at an even pace from f0 to f1
  const route = (pts, f0, f1) => f => {
    const P = pts.map(p => val(p, f)); const seg = []; let tot = 0;
    for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); tot += l }
    let d = smooth(f, f0, f1) * tot;
    for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const u = seg[i] ? Math.min(1, d / seg[i]) : 1; return mix(P[i], P[i + 1], u) } d -= seg[i] }
    return P[P.length - 1];
  };
  const snapAt = f => { const s0 = SNAP / (K.RD * 0.95); return s0 + (1 - s0) * EASE(lin(f - CUT.ring, 0, 4)) }; // as RingScene
  const ringFrac = f => 0.831 * EASE(lin(f - CUT.ring + 3, 0, 54)); // as RingScene
  K.qFrac = f => 0.619 * smooth(f - Q, 3, 20); // the self-assessed ring and its number, both counting up
  const arcAt = (c, rad, frac) => [c[0] + rad * Math.sin(2 * Math.PI * frac), c[1] - rad * Math.cos(2 * Math.PI * frac)];
  // the arc heads the dot rides: the 83.1 ring from the drop to the first whip, the 61.9 ring after the quiz
  const head1 = f => f < CUT.result ? arcAt(K.RC, R * snapAt(f), ringFrac(f)) : pushed(arcAt(K.RC, R, 0.831), H.result, f);
  const qHead = f => pushed(arcAt(K.QC, R, K.qFrac(f)), H.qres, f);
  // the left gutter of the rating rows (fixed x, between the plate edge and the labels), row centres at rest
  const GX = 118, row = y => f => [GX, pushed([GX, y], H.result, f)[1]];
  const DUR = [260, 415, 574, 730, 888].map(row), OPP = [260, 417, 573, 732].map(row);
  // the comparable rows: the gutter between the plate edge and the row boxes
  const LIKE = [667, 782, 895].map(y => [111, y]);
  // the explorer's view tabs (the dot sits just above the chosen one, clear of the pointer) and a clear lane to the right of its cards
  const tab = x => f => tracked([x, 42], Math.min(f, CUT.end) - CH, dChart);
  const TSECT = tab(1466.5), TSCORE = tab(1602.3), TMAP = tab(1404);
  // the calculator: the gutter between its two cards, level with "$565K"; the dot rides it as the plate eases back
  const c1 = camAt(K.PROFIT_KEYS, 999, VW, VH);
  K.GPAGE = [(885 - FX - c1.tx) / c1.z, (318 - FY - c1.ty) / c1.z];
  const gutter = f => { const c = camAt(K.PROFIT_KEYS, f - CUT.profit, VW, VH); return pushed([FX + c.tx + K.GPAGE[0] * c.z, FY + c.ty + K.GPAGE[1] * c.z], H.profit, f) };
  const kickReturn = f => mix(K.PDOT, gutter(f), smooth(f, CUT.profit, CUT.profit + 3));
  const dRes = CUT.inputs - CUT.result, dQres = PT - Q, dChart = CUT.end - CH;
  const mapAt = f => pushed(MAPS, H.result, f);
  const youAt = f => pushed(YOUS, H.qres, f);
  const hpAt = f => tracked(K.HP, Math.min(f, CUT.end) - CH, dChart);
  const hpCloud = f => { const s = cloudScale(f); return [CENTER[0] + (K.HP[0] - CENTER[0]) * s, CENTER[1] + (K.HP[1] - CENTER[1]) * s] };
  K.mapEnd = mapAt(CUT.inputs); K.youEnd = youAt(PT); K.hpEnd = hpAt(CUT.end); K.likeEnd = LIKE[2]; K.profitEnd = gutter(CUT.index);
  const mapR = f => K.dotR * holdPush(H.result, f).s, youR = f => K.dotR * holdPush(H.qres, f).s;
  const S = { spring: true }; // a step that lands like a spring with damping 200: fast, then settles, no overshoot
  // One key per "be here on this frame". Between keys the dot eases; two keys with the same place are a hold.
  // p and r may be functions of the frame (places that ride a pushing plate, the radius that builds with the profit).
  // A key's options: via (a control point the path curves through, to keep clear of type), rIn (frames the radius
  // takes), path (the place function is the whole route), spring (the stepped landing).
  const D0 = [GX, 260]; // the first rating row's gutter, where the dot waits through each whip into the ratings
  const keys = [
    [CUT.dots, K.LOGO, 3], [CUT.dots + 15, CENTER, 16], [CUT.dots + 61, CENTER, 16], [CUT.dots + 101, hpCloud, DOCK_R], // introduced at the centre, then to its place in the map
    [CUT.ring - 15, hpCloud, DOCK_R], [CUT.ring - 3, K.RC, DOCK_R], [DROP - 1, K.RC, DOCK_R], // the pill collapses onto it
    [DROP + 7, head1, 0], [DROP + 11, head1, 10], [485, head1, 10], // on the drop it opens into the ring, then buds on the arc's head and rides it
    [509, route([head1, [1300, 120], [GX, 120], D0], 485, 509), 8, { path: true }], // over the ring and along the top, down the gutter, before the whip
    [524, D0, 8], [534, DUR[0], 8], [540, DUR[1], 8, S], [549, DUR[1], 8], [555, DUR[2], 8, S], [564, DUR[2], 8], [570, DUR[3], 8, S], [579, DUR[3], 8], [585, DUR[4], 8, S], [600, DUR[4], 8], // one rating per kick
    [627, D0, 8], [643, D0, 8], [654, OPP[0], 8], [660, OPP[1], 8, S], [669, OPP[1], 8], [675, OPP[2], 8, S], [684, OPP[2], 8], [690, OPP[3], 8, S], [700, OPP[3], 8], // back up the gutter, through the whip, down the opportunity ratings
    [733, route([OPP[3], [GX, 78], DOCK], 700, 733), DOCK_R, { path: true }], [749, DOCK, DOCK_R], [762, mapAt, mapR], [CUT.inputs, mapAt, mapR], // up the gutter and along the top to the corner, then onto its own dot on the map
    [CUT.inputs + 20, K.RADIO, 8], [CUT.like, K.RADIO, 8], [1013, route([K.RADIO, [930, 372], [1300, 372], [1300, 600], [LIKE[0][0], 600], LIKE[0]], CUT.like, 1013), 7, { path: true }], // the form's radio, then round the type to the gutter
    [1147, LIKE[0], 7], [1153, LIKE[0], 7], [1173, LIKE[0], 7], [1179, LIKE[1], 7, S], [1203, LIKE[1], 7], [1209, LIKE[2], 7, S], [CUT.nine, LIKE[2], 7], // each comparable with the pointer
    [CUT.nine + 18, K.QC, 13], [Q, K.QC, 13], // the quiz ring's centre
    [Q + 7, qHead, 0], [Q + 11, qHead, 10], [1512, qHead, 10], // opens into the result ring, buds on its head and rides it
    [1527, route([qHead, [1325, 417], [1420, 190], DOCK], 1512, 1527), DOCK_R, { path: true }], [1569, DOCK, DOCK_R], [Q + 114, youAt, youR], [PT, youAt, youR], // round the ring to the corner before the scroll, then onto its dot on that page's map
    [PT + 28, K.PDOT, 7, { via: [400, 380] }], [CUT.profit, K.PDOT, 32], [CUT.profit + 20, kickReturn, 10, { path: true, rIn: 4 }], [CUT.index, gutter, 10], [CUT.index + 16, K.HP, DOCK_R], // in from the card's left edge, grows beside the profit, rests beside "$565K" in the calculator, then into the index
    [CH, hpAt, DOCK_R], [CH + 45, hpAt, DOCK_R], [CH + 60, route([hpAt, [1700, 518], [1700, 42], TSECT], CH + 45, CH + 60), 6, { path: true }], // on the explorer map, then by a clear lane to the tab that is chosen
    [CH + 114, TSECT, 6], [CH + 120, TSCORE, 6, S], [CH + 174, TSCORE, 6], [CH + 180, TMAP, 6, S], [CH + 210, TMAP, 6], // tab to tab on each click
    [CH + 227, route([TMAP, [1700, 42], [1700, 518], hpAt], CH + 210, CH + 227), DOCK_R, { path: true }], [HIT - 30, hpAt, DOCK_R], [HIT, K.STAR, 9], // back to its place on the map, then last into the mark
  ];
  // locator rings: [first frame, frames to close, last frame, start radius, end radius]
  const rings = [[CUT.dots + 19, 17, CUT.dots + 104, 90, 30], [CUT.search + 82, 12, CUT.search + 104, 70, 24], [760, 24, CUT.inputs - 8, 150, 28], [Q + 114, 22, PT - 8, 150, 28], [CH + 6, 20, CH + 53, 60, 24], [CH + 229, 14, CUT.end + 4, 60, 24]];
  // the two moments the dot opens into a score ring: on the frame the ring appears the dot is the ring, a full blue
  // stroke on it, which hands over to the drawing arc in 4 frames; the dot is never over the number
  const opens = [[DROP, K.RC, snapAt], [Q, K.QC, () => 1]];
  const at = f => {
    const o = { x: 0, y: 0, r: DOCK_R, a: 0, fill: 1, stroke: 0, white: 0, loc: 0, la: 0, pulse: 0, halo: false, ex: null };
    if (f >= HIT && f < HIT + 17) { o.x = K.STAR[0]; o.y = K.STAR[1]; o.pulse = lin(f, HIT, HIT + 16) } // one clean expanding stroke from the point of impact
    for (const [f0, c, sn] of opens) if (f >= f0 && f < f0 + 5) o.ex = { x: c[0], y: c[1], r: R * sn(f), w: RW, fill: 0, a: 1 - lin(f, f0, f0 + 5) };
    if (f < CUT.dots || f > HIT + 3) return o;
    let i = 0; while (i < keys.length - 2 && f >= keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1]; const opt = b[3] || {};
    const t = opt.spring ? spring6(lin(f, a[0], b[0])) : smooth(f, a[0], b[0]);
    const pa = val(a[1], f), pb = val(b[1], f); let p = mix(pa, pb, t);
    if (opt.path) p = val(b[1], f); // the key's place is the whole route
    if (opt.via) { const s = smooth(f, a[0], b[0]), c = opt.via; p = [0, 1].map(k => (1 - s) * (1 - s) * pa[k] + 2 * s * (1 - s) * c[k] + s * s * pb[k]) }
    if (b[0] === HIT) p = [p[0], p[1] - 70 * Math.sin(Math.PI * t)]; // the last flight arcs up into the star
    const tr = opt.rIn ? smooth(f, a[0], a[0] + opt.rIn) : t; // rIn: the radius changes over the first frames only
    o.x = p[0]; o.y = p[1]; o.r = Math.max(0, val(a[2], f) + (val(b[2], f) - val(a[2], f)) * tr);
    if (f >= PT + 28 && f <= CUT.profit) o.r = 7 + 25 * build((f - PT - 8) / (CUT.profit - PT - 10));
    o.a = lin(f, CUT.dots, CUT.dots + 4) * (1 - lin(f, HIT, HIT + 3));
    if ((f >= DROP && f < DROP + 7) || (f >= Q && f < Q + 7)) o.a = 0; // it is the ring for those frames
    o.halo = (f >= DROP + 7 && f < 487) || (f >= Q + 7 && f < 1514); // a black keyline while it sits on a blue arc
    if (f >= CUT.nine + 4 && f < Q) { // in the quiz ring it is an outline that fills by a ninth with every answer
      const n = Math.max(0, Math.min(9, Math.floor((f - CUT.quiz - 60) / 15) + 1)); o.stroke = lin(f, CUT.nine + 4, CUT.nine + 14); o.fill = 1 - o.stroke * (1 - (f >= Q - 5 ? 1 : n / 9));
    }
    for (const [f0, n, f1, r0, r1] of rings) if (f >= f0 && f <= f1) { o.loc = r0 + (r1 - r0) * smooth(f, f0, f0 + n); o.la = lin(f, f0, f0 + 5) * (1 - lin(f, f1 - 7, f1)) }
    return o;
  };
  return { K, at, keys };
};

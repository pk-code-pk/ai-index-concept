import React from 'react';
import { AbsoluteFill, useCurrentFrame, random } from 'remotion';
import { base, heading, MUTED, EASE, prog, rise } from './theme.js';

export const DotsCountFrames = 105;
const N = 5947;
const BOX = { x: 1010, y: 90, w: 810, h: 900 };
// quadrant colours from the app's map: Star, Fortress, Hail Mary, Cooked
const COLORS = ['#4d8dff', '#22a67a', '#d95926', '#6f7786'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gauss = (s) => Math.sqrt(-2 * Math.log(1 - random(s + 'a') * 0.999)) * Math.cos(2 * Math.PI * random(s + 'b'));

const DOTS = Array.from({ length: N }, (_, i) => {
  const s = `dot-${i}`;
  const g1 = gauss(s + 'x');
  const g2 = gauss(s + 'y');
  // durability on x, opportunity on y, mildly anti-correlated dense cloud
  const dur = clamp(52 + g1 * 15, 3, 97);
  const opp = clamp(48 - g1 * 5 + g2 * 15, 3, 97);
  const q = dur >= 52 ? (opp >= 48 ? 0 : 1) : opp >= 48 ? 2 : 3;
  return {
    tx: BOX.x + (dur / 100) * BOX.w,
    ty: BOX.y + (1 - opp / 100) * BOX.h,
    sx: random(s + 'sx') * 2200 - 140,
    sy: random(s + 'sy') * 1360 - 140,
    delay: random(s + 'd') * 30,
    q,
  };
});
const MX = BOX.x + 0.52 * BOX.w;
const MY = BOX.y + 0.52 * BOX.h;

export const DotsCount = () => {
  const frame = useCurrentFrame();
  const paths = ['', '', '', ''];
  for (let i = 0; i < N; i++) {
    const d = DOTS[i];
    const t = clamp((frame - d.delay) / 52, 0, 1);
    const e = EASE(t);
    const x = d.sx + (d.tx - d.sx) * e;
    const y = d.sy + (d.ty - d.sy) * e;
    paths[d.q] += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
  }
  const count = Math.round(prog(frame, 10, 84) * N);
  const lines = prog(frame, 50, 84);
  return (
    <AbsoluteFill style={base}>
      <svg width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <g stroke="rgba(255,255,255,0.16)" strokeWidth={1.5} opacity={lines}>
          <line x1={MX} y1={BOX.y} x2={MX} y2={BOX.y + BOX.h} />
          <line x1={BOX.x} y1={MY} x2={BOX.x + BOX.w} y2={MY} />
        </g>
        <g fill="none" strokeWidth={5} strokeLinecap="round" opacity={0.4 + 0.5 * prog(frame, 0, 40)}>
          {paths.map((d, i) => (
            <path key={i} d={d} stroke={COLORS[i]} />
          ))}
        </g>
      </svg>
      <div style={{ position: 'absolute', left: 110, bottom: 96, display: 'flex', alignItems: 'baseline', gap: 28, ...rise(frame, 4) }}>
        <span style={{ ...heading, fontSize: 220 }}>{count.toLocaleString('en-US')}</span>
        <span style={{ fontSize: 52, color: MUTED, letterSpacing: '-0.02em' }}>companies</span>
      </div>
    </AbsoluteFill>
  );
};

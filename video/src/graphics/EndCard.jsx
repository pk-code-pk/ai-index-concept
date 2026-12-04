import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import LOGO from './logo.json';
import { base, prog, rise } from './theme.js';

export const EndCardFrames = 120;
// same order and offsets as the site's intro: [start frame, dx, dy] in logo units (y flipped for SVG)
const PLAN = { center: [3, 0, 150], 'top-left': [8, -210, -90], 'top-right': [10, 210, -90], top: [15, 0, -190] };
const SLIDE = 34;

export const EndCard = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ ...base, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 60 }}>
          <svg viewBox="0 0 1000 770" width={190} height={146.3} style={{ overflow: 'visible' }}>
            <g fill="#fff">
              {Object.keys(PLAN).map((id) => {
                const [at, dx, dy] = PLAN[id];
                const p = prog(frame, at, at + SLIDE);
                return <path key={id} d={LOGO[id]} opacity={prog(frame, at, at + 14)} transform={`translate(${dx * (1 - p)} ${dy * (1 - p)})`} />;
              })}
            </g>
          </svg>
          <div style={{ fontSize: 142, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1, ...rise(frame, 30, 28, 0), transform: `translateX(${(1 - prog(frame, 30, 58)) * -24}px)` }}>Ciridae</div>
        </div>
        <div style={{ ...rise(frame, 48, 26, 24), marginTop: 84, fontSize: 88, fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1 }}>Talk to Ciridae.</div>
        <div
          style={{
            ...rise(frame, 66, 26, 24),
            marginTop: 56,
            height: 96,
            padding: '0 52px',
            borderRadius: 9999,
            backgroundColor: '#fff',
            color: '#000',
            fontSize: 32,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          Talk to Ciridae
        </div>
      </div>
    </AbsoluteFill>
  );
};

import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { base, heading, MUTED, LINE, prog, rise } from './theme.js';

export const ProfitRollFrames = 90;
const TARGET = 565000;

// same formatting as the app's estimator
const money = (x) => {
  if (x >= 1e6) return `$${(x / 1e6).toFixed(1)}M`;
  if (x >= 1e3) return `$${Math.round(x / 1e3)}K`;
  return `$${Math.round(x)}`;
};

export const ProfitRoll = () => {
  const frame = useCurrentFrame();
  const value = TARGET * prog(frame, 14, 92);
  return (
    <AbsoluteFill style={{ ...base, alignItems: 'center', justifyContent: 'center' }}>
      <div
        style={{
          ...rise(frame, 0, 24, 30),
          width: 1160,
          boxSizing: 'border-box',
          padding: '64px 72px 68px',
          borderRadius: 40,
          border: `2px solid ${LINE}`,
          backgroundColor: '#0a0b0d',
        }}
      >
        <div style={{ fontSize: 36, fontWeight: 500, letterSpacing: '-0.01em' }}>Year-one EBITDA uplift</div>
        <div style={{ ...heading, fontSize: 280, letterSpacing: '-0.045em', marginTop: 56, marginLeft: -10 }}>{money(value)}</div>
        <div style={{ marginTop: 52, fontSize: 36, color: MUTED, ...rise(frame, 40, 24, 16) }}>Revenue per employee, $182K to $190K</div>
      </div>
    </AbsoluteFill>
  );
};

import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { base, heading, BLUE, MUTED, prog } from './theme.js';

export const ScoreRevealFrames = 90;
const SCORE = 83.1;
const SIZE = 460;
const STROKE = 34;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

export const ScoreReveal = () => {
  const frame = useCurrentFrame();
  const p = prog(frame, 8, 68);
  const shown = SCORE * p;
  const appear = prog(frame, 0, 18);
  return (
    <AbsoluteFill style={{ ...base, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: SIZE, height: SIZE, opacity: appear }}>
        <svg width={SIZE} height={SIZE} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={STROKE} />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke={BLUE}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${(shown / 100) * C} ${C}`}
            opacity={shown > 0.2 ? 1 : 0}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ ...heading, fontSize: 150, letterSpacing: '-0.045em' }}>{shown.toFixed(1)}</span>
          <span style={{ marginTop: 14, fontSize: 25, color: MUTED }}>AI score, out of 100</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

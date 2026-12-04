import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { base, MUTED, LINE, rise } from './theme.js';

export const MatchRowsFrames = 90;
const ROWS = [
  { name: 'Rollins', match: 'Close match', opp: '37.5' },
  { name: 'Cintas', match: 'Similar', opp: '37.5' },
  { name: 'ABM Industries', match: 'Loose match', opp: '35.0' },
];

export const MatchRows = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ ...base, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 1180 }}>
        {ROWS.map((r, i) => (
          <div
            key={r.name}
            style={{
              ...rise(frame, 8 + i * 6, 26, 36),
              display: 'flex',
              alignItems: 'center',
              padding: '44px 12px',
              borderTop: i ? `2px solid ${LINE}` : 'none',
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 62, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.1 }}>{r.name}</div>
              <div style={{ marginTop: 12, fontSize: 32, color: MUTED }}>{r.match}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 62, fontWeight: 500, letterSpacing: '-0.035em', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{r.opp}</div>
              <div style={{ marginTop: 12, fontSize: 28, color: MUTED }}>opportunity</div>
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

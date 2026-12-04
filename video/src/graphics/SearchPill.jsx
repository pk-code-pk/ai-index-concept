import React from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';
import { base, EASE, rise } from './theme.js';

export const SearchPillFrames = 90;
const TEXT = 'Planet DDS';
const TYPE_AT = 26;
const PER = 3;
const PRESS_AT = 66;

export const SearchPill = () => {
  const frame = useCurrentFrame();
  const typed = Math.max(0, Math.min(TEXT.length, Math.floor((frame - TYPE_AT) / PER) + 1));
  const typing = frame >= TYPE_AT - 2 && frame < TYPE_AT + TEXT.length * PER + 6;
  const caretOn = typing || Math.floor(frame / 14) % 2 === 0;
  const press = interpolate(frame, [PRESS_AT, PRESS_AT + 5, PRESS_AT + 16], [1, 0.97, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE });
  return (
    <AbsoluteFill style={{ ...base, alignItems: 'center', justifyContent: 'center' }}>
      <div
        style={{
          ...rise(frame, 0, 22, 24),
          width: 900,
          height: 120,
          boxSizing: 'border-box',
          borderRadius: 9999,
          border: '2px solid rgba(255,255,255,0.15)',
          backgroundColor: '#050506',
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          paddingLeft: 46,
          paddingRight: 15,
        }}
      >
        <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#aab1bf" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
          <path d="m21 21-4.34-4.34" />
          <circle cx={11} cy={11} r={8} />
        </svg>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', fontSize: 34, letterSpacing: '-0.01em', whiteSpace: 'pre' }}>
          <span>{TEXT.slice(0, typed)}</span>
          <span style={{ width: 3, height: 44, marginLeft: 3, borderRadius: 2, backgroundColor: '#fff', opacity: caretOn ? 1 : 0 }} />
        </div>
        <div
          style={{
            flexShrink: 0,
            height: 90,
            padding: '0 40px',
            borderRadius: 9999,
            backgroundColor: '#fff',
            color: '#000',
            fontSize: 29,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            transform: `scale(${press})`,
          }}
        >
          See your score
        </div>
      </div>
    </AbsoluteFill>
  );
};

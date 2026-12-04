import '@fontsource-variable/geist';
import { Easing, interpolate, delayRender, continueRender } from 'remotion';

export const FONT = "'Geist Variable', sans-serif";
export const BLUE = '#4d8dff';
export const MUTED = 'rgba(255,255,255,0.6)';
export const LINE = 'rgba(255,255,255,0.1)';
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

export const base = {
  backgroundColor: 'transparent',
  color: '#fff',
  fontFamily: FONT,
  fontFeatureSettings: '"ss01", "cv11"',
  WebkitFontSmoothing: 'antialiased',
};
export const heading = { fontWeight: 500, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' };

// eased 0..1 progress between two frames
export const prog = (frame, from, to) =>
  interpolate(frame, [from, to], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE });

// fade up: opacity plus a small rise
export const rise = (frame, from, dur = 24, dist = 28) => {
  const p = prog(frame, from, from + dur);
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` };
};

// hold rendering until Geist is ready so stills never fall back to a system font
if (typeof document !== 'undefined' && document.fonts) {
  const handle = delayRender('Geist font');
  Promise.all([document.fonts.load(`400 20px ${FONT}`), document.fonts.load(`500 20px ${FONT}`), document.fonts.load(`600 20px ${FONT}`)])
    .then(() => document.fonts.ready)
    .then(() => continueRender(handle))
    .catch(() => continueRender(handle));
}

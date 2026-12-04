// prints the hero dot's track around every boundary and event, and checks it for jumps, pops and absences
import fs from 'node:fs';
import { CUT, HIT, DROP, makeHero } from './src/hero.js';
const T = JSON.parse(fs.readFileSync('./src/timing.json'));
const H = makeHero(T);
const marks = { ...CUT, drop: DROP, hit: HIT };
for (const [name, f0] of Object.entries(marks)) {
  if (name === 'total') continue;
  const row = []; for (let f = f0 - 3; f <= f0 + 3; f++) { const h = H.at(f); row.push(h.a > 0.01 ? `${Math.round(h.x)},${Math.round(h.y)} r${h.r.toFixed(0)}` : 'off') }
  console.log(name.padEnd(12), String(f0).padStart(4), row.join(' | '));
}
let worst = 0, at = 0, pops = [], gap = 0, longest = 0, from = 0, first = -1;
for (let f = 1; f < CUT.total; f++) {
  const a = H.at(f - 1), b = H.at(f);
  if (a.a > 0.05 && b.a > 0.05) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > worst) { worst = d; at = f } }
  if (Math.abs(a.a - b.a) > 0.34) pops.push(f);
  if (b.a > 0.5 || (b.ex && b.ex.a > 0.5)) { if (first < 0) first = f; if (gap > longest) { longest = gap; from = f - gap } gap = 0 } else if (first >= 0 && f <= HIT) gap++;
}
console.log('largest frame-to-frame move while visible: %s px at frame %d', worst.toFixed(1), at);
console.log('opacity steps over 0.34 in one frame:', pops.join(',') || 'none');
console.log('first visible at frame %d (%s s); longest absence between then and the final hit: %d frames', first, (first / 30).toFixed(2), longest, longest ? 'from ' + from : '');

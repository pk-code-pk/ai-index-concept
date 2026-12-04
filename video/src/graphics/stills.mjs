// Renders preview stills one at a time, waiting whenever a recording is in progress.
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { existsSync, readdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(import.meta.dirname, '../..');
const busy = () => {
  if (existsSync(path.join(root, '.recording'))) return true;
  try { return execSync('pgrep -f "film-v"', { stdio: 'pipe' }).toString().trim().length > 0; } catch { return false; }
};
const clear = async () => { while (busy()) await new Promise((r) => setTimeout(r, 5000)); };
const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
const shellDir = readdirSync(cache).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
const sub = readdirSync(path.join(cache, shellDir)).find((d) => d.startsWith('chrome-'));
const browserExecutable = path.join(cache, shellDir, sub, 'chrome-headless-shell');

const want = process.argv.slice(2).map((a) => a.split(':')).map(([n, f]) => [n, Number(f)]);
await clear();
const serveUrl = await bundle({ entryPoint: path.join(root, 'src/index.js') });
const composition = await selectComposition({ serveUrl, id: 'GraphicsPreview', browserExecutable });
for (const [name, frame] of want) {
  await clear();
  await renderStill({ composition, serveUrl, frame, output: path.join(root, `out/g_${name}.png`), browserExecutable });
  console.log('done', name, frame);
}

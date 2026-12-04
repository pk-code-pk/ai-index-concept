// node stills.mjs <outDir> <scale> <frame> <frame> ...   one bundle, one browser, many stills
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import { execSync } from 'node:child_process';
import path from 'node:path';
const [out, scale, ...frames] = process.argv.slice(2);
const exe = execSync('ls -d ~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-*/chrome-headless-shell | tail -1', { shell: '/bin/zsh' }).toString().trim();
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.js') });
const browser = await openBrowser('chrome', { browserExecutable: exe, chromiumOptions: { gl: 'angle' } });
const composition = await selectComposition({ serveUrl, id: 'Launch', puppeteerInstance: browser });
console.log('total frames', composition.durationInFrames);
for (const fr of frames) { await renderStill({ composition, serveUrl, frame: +fr, output: path.join(out, String(fr).padStart(4, '0') + '.jpg'), imageFormat: 'jpeg', jpegQuality: 85, scaleFactor: +scale, puppeteerInstance: browser }); }
await browser.close({ silent: true });
process.exit(0);

import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire('D:/Cursos/Global Tracking/src/web/package.json');
const { chromium } = require('playwright');

const root = path.dirname(fileURLToPath(import.meta.url));
const pageUrl = pathToFileURL(path.join(root, 'index.html')).href;
const outDir = path.join(root, 'frames');
const thumbDir = path.join(root, 'thumbs');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(thumbDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', m => { if (m.type() === 'error') problems.push('CONSOLE: ' + m.text()); });
page.on('requestfailed', r => problems.push('REQFAIL: ' + r.url()));
await page.goto(pageUrl, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
});
const total = await page.evaluate(() => {
  window.__scenes = [...document.querySelectorAll('.scene')];
  document.body.classList.add('render');
  return window.__scenes.length;
});
console.log('scenes:', total, 'images:', await page.evaluate(() => document.images.length));

for (const n of [...Array(total).keys()]) {
  await page.evaluate((n) => {
    const host = document.getElementById('render-host');
    host.style.transform = 'none';
    host.innerHTML = '';
    host.appendChild(window.__scenes[n]);
    return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  }, n);
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 30000 }).catch(() => {});
  await page.screenshot({ path: path.join(outDir, 'scene-' + (n + 1) + '.png'), clip: { x: 0, y: 0, width: 1080, height: 1920 } });
}

await page.setViewportSize({ width: 360, height: 640 });
for (const n of [...Array(total).keys()]) {
  await page.evaluate((n) => {
    const host = document.getElementById('render-host');
    host.style.transform = 'scale(0.3333333)';
    host.style.transformOrigin = 'top left';
    host.innerHTML = '';
    host.appendChild(window.__scenes[n]);
    return new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  }, n);
  await page.screenshot({ path: path.join(thumbDir, 'scene-' + (n + 1) + '.jpg'), type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: 360, height: 640 } });
}

await browser.close();
console.log('done. problems:', problems.length ? problems.slice(0, 10) : 'none');
if (problems.length) process.exitCode = 1;

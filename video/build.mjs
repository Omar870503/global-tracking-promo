// Renders the promo video: frames from video/promo.html via Playwright + audio
// from music.mjs + H.264/AAC mux with the portable ffmpeg in tools/.
//
//   node video/build.mjs --format=both         full render (9x16 + 16x9 mp4)
//   node video/build.mjs --samples=1.5,5,9     sample frames for visual QA
//   node video/build.mjs --format=9x16 --fps=30
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildHtml } from './build-html.mjs';
import { renderMusic } from './music.mjs';

const require = createRequire('D:/Cursos/Global Tracking/src/web/package.json');
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, 'out');
const FORMATS = {
  '9x16': { mode: 'vertical', w: 1080, h: 1920, file: 'global-tracking-promo-9x16.mp4' },
  '16x9': { mode: 'wide', w: 1920, h: 1080, file: 'global-tracking-promo-16x9.mp4' },
};

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/);
    return m ? [m[1], m[2] === undefined ? 'true' : m[2]] : [a, 'true'];
  })
);

function findFfmpeg() {
  const tools = path.join(here, '..', 'tools');
  if (fs.existsSync(tools)) {
    for (const d of fs.readdirSync(tools)) {
      const p = path.join(tools, d, 'bin', 'ffmpeg.exe');
      if (fs.existsSync(p)) return p;
    }
  }
  return 'ffmpeg';
}

async function openPage(browser, mode) {
  const fmt = Object.values(FORMATS).find((f) => f.mode === mode);
  const context = await browser.newContext({ viewport: { width: fmt.w, height: fmt.h }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push('CONSOLE: ' + m.text()); });
  page.on('pageerror', (e) => problems.push('PAGEERROR: ' + e.message));
  page.on('requestfailed', (r) => problems.push('REQFAIL: ' + r.url()));
  const url = new URL('file:///' + path.join(here, 'promo.html').replace(/\\/g, '/'));
  url.searchParams.set('mode', mode);
  await page.goto(url.href, { waitUntil: 'load' });
  await page.evaluate(() => window.__ready);
  const cdp = await context.newCDPSession(page);
  return { context, page, cdp, problems, fmt };
}

async function shot(cdp) {
  const res = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, captureBeyondViewport: false });
  return Buffer.from(res.data, 'base64');
}

async function renderSamples(browser, times) {
  const dir = path.join(outDir, 'samples');
  fs.mkdirSync(dir, { recursive: true });
  for (const key of Object.keys(FORMATS)) {
    const fmt = FORMATS[key];
    const { page, cdp, context, problems } = await openPage(browser, fmt.mode);
    for (const t of times) {
      await page.evaluate((tt) => window.__renderAt(tt), t);
      const buf = await shot(cdp);
      const f = path.join(dir, `${key}-${String(t).replace('.', '_')}.jpg`);
      fs.writeFileSync(f, buf);
      console.log('sample', f);
    }
    if (problems.length) console.log(`[${key}] problems:`, problems.slice(0, 6));
    await context.close();
  }
}

async function renderFrames(browser, key, fps) {
  const fmt = FORMATS[key];
  const dir = path.join(outDir, 'frames', key);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const { page, cdp, context, problems } = await openPage(browser, fmt.mode);
  const total = await page.evaluate(() => window.__TOTAL);
  console.log(`[${key}] duration ${total}s @ ${fps} fps`);
  const frames = Math.round(total * fps);
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    const t = Math.min(total - 0.0001, i / fps);
    await page.evaluate((tt) => window.__renderAt(tt), t);
    const buf = await shot(cdp);
    fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), buf);
    if (i % 60 === 0 || i === frames - 1) {
      const el = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`[${key}] frame ${i + 1}/${frames} t=${t.toFixed(2)}s (${el}s elapsed)`);
    }
  }
  if (problems.length) console.log(`[${key}] problems:`, problems.slice(0, 8));
  await context.close();
  return { dir, frames };
}

function encode(key, dir, fps, audio) {
  const fmt = FORMATS[key];
  const ffmpeg = findFfmpeg();
  const out = path.join(outDir, fmt.file);
  const a = [
    '-y', '-hide_banner', '-loglevel', 'warning',
    '-framerate', String(fps),
    '-i', path.join(dir, 'f%05d.jpg'),
    '-i', audio,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-r', String(fps),
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart',
    out,
  ];
  console.log('ffmpeg', ffmpeg, a.join(' ').slice(0, 200));
  const r = spawnSync(ffmpeg, a, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed with status ' + r.status);
  return out;
}

const browser = await chromium.launch();
try {
  if (args.samples) {
    const times = String(args.samples).split(',').map(Number);
    await renderSamples(browser, times);
  } else {
    const built = buildHtml();
    console.log('promo.html', built.bytes, 'bytes');
    fs.mkdirSync(outDir, { recursive: true });
    const audio = path.join(outDir, 'music.wav');
    if (!fs.existsSync(audio) || args.music) {
      const m = renderMusic(audio);
      console.log('music.wav', m.bytes, 'bytes');
    }
    const fps = Number(args.fps || 30);
    const keys = args.format === 'both' || !args.format ? ['9x16', '16x9'] : [args.format];
    for (const key of keys) {
      if (!FORMATS[key]) throw new Error('unknown format ' + key);
      const { dir } = await renderFrames(browser, key, fps);
      const out = encode(key, dir, fps, audio);
      const stat = fs.statSync(out);
      console.log('WROTE', out, (stat.size / 1048576).toFixed(1) + ' MB');
    }
  }
} finally {
  await browser.close();
}

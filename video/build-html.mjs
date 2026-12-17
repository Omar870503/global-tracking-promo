// Builds video/promo.html by extracting the design system CSS and the 7 scene
// sections from the approved storyboard (storyboard/index.html).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const storyboard = path.join(root, 'storyboard', 'index.html');

export function buildHtml() {
  const src = fs.readFileSync(storyboard, 'utf8');

  const cssStart = src.indexOf('/* =========== VIDEO FRAME DESIGN SYSTEM');
  if (cssStart < 0) throw new Error('design system CSS marker not found');
  const cssEnd = src.indexOf('</style>', cssStart);
  if (cssEnd < 0) throw new Error('</style> not found after design system CSS');
  const css = src.slice(cssStart, cssEnd);

  const sections = [...src.matchAll(/<section class="scene s(\d)"[^>]*>[\s\S]*?<\/section>/g)];
  if (sections.length !== 7) throw new Error('expected 7 scenes, got ' + sections.length);
  const ordered = [...sections].sort((a, b) => Number(a[1]) - Number(b[1]));
  const scenesHtml = ordered.map((m) => m[0]).join('\n');

  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Global Tracking — promo render</title>
<link rel="stylesheet" href="../assets/fonts/gf.css">
<style>
${css}
</style>
<link rel="stylesheet" href="promo.css">
</head>
<body class="render">
<div id="stage">
  <div id="scenes">
${scenesHtml}
  </div>
  <div id="fade"></div>
</div>
<script src="timeline.js"></script>
</body>
</html>
`;
  const out = path.join(here, 'promo.html');
  fs.writeFileSync(out, html);
  return { out, bytes: html.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const r = buildHtml();
  console.log('wrote', r.out, r.bytes, 'bytes');
}

function pathToFileURL(p) {
  return new URL('file:///' + p.replace(/\\/g, '/'));
}

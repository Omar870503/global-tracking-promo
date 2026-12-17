# Promo video pipeline

Renders the 28 s Global Tracking promo (vertical 9:16 and wide 16:9) from the
approved storyboard design, with a synthesized synth soundtrack.

## Layout

| Path | What |
| --- | --- |
| `storyboard/index.html` | Approved storyboard (design system CSS + 7 static scene layouts) |
| `build-html.mjs` | Extracts the design CSS and the 7 `.scene` sections into `promo.html` |
| `promo.css` | Render-only overrides: stage, fades, CTA shine, 16:9 left column |
| `timeline.js` | Deterministic animation engine: `window.__renderAt(seconds)` |
| `music.mjs` | Synthesizes `out/music.wav` (pad + arpeggio + bass + drums + riser) |
| `build.mjs` | Frames via Playwright → H.264/AAC mux with the portable ffmpeg |
| `out/global-tracking-promo-9x16.mp4` | 1080×1920, 30 fps, 28 s |
| `out/global-tracking-promo-16x9.mp4` | 1920×1080, 30 fps, 28 s |

## Commands

```bash
node video/build.mjs --format=both --fps=30        # full render of both formats
node video/build.mjs --format=9x16 --fps=30        # one format only
node video/build.mjs --samples=1.5,9.8,26.2        # QA stills in out/samples/
node video/build.mjs --format=both --music         # regenerate the soundtrack too
```

`ffmpeg.exe` is expected under `tools/<build>/bin/ffmpeg.exe` (portable build, not
on PATH).

## Scene timing

| Scene | Window | Content |
| --- | --- | --- |
| 1 | 0.0–3.0 s | Hook: live map, route draws itself |
| 2 | 3.0–7.0 s | Web dashboard reveal, KPI count-up |
| 3 | 7.0–11.5 s | Route planning + stop reorder |
| 4 | 11.5–16.0 s | Driver app: geofence, photo evidence |
| 5 | 16.0–20.0 s | Live fleet monitoring + route playback |
| 6 | 20.0–24.0 s | Security (JWT/BCrypt, rotating refresh tokens, per-company scope, signed private photos) |
| 7 | 24.0–28.0 s | Status badge + CTA |

## CTA contact

Scene 7 CTA: "Solicita acceso anticipado →" with "Escríbenos por WhatsApp ·
+56 9 7192 3505" (`https://wa.me/56971923505`). To change it, edit the `.cta` /
`.ctaSmall` text in the scene 7 block of `storyboard/index.html` and re-run the
render.

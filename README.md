# Global Tracking — video promocional

Video promocional de 28 segundos para **Global Tracking** (logística en tiempo real
para PyMEs de Chile): muestra el funcionamiento de la plataforma, el estado
«en desarrollo · etapa final» y los controles de seguridad, con música synth y
texto en pantalla.

## Entregables

| Archivo | Formato | Duración |
| --- | --- | --- |
| [`video/out/global-tracking-promo-9x16.mp4`](video/out/global-tracking-promo-9x16.mp4) | Vertical 9:16 · 1080×1920 · 30 fps · H.264 + AAC | 28 s |
| [`video/out/global-tracking-promo-16x9.mp4`](video/out/global-tracking-promo-16x9.mp4) | Horizontal 16:9 · 1920×1080 · 30 fps · H.264 + AAC | 28 s |

## Estructura

| Ruta | Contenido |
| --- | --- |
| `storyboard/` | Storyboard aprobado: diseño de las 7 escenas y sus cuadros estáticos (`storyboard/index.html`, `frames/`, `thumbs/`) |
| `video/` | Pipeline de render: extracción del diseño a `promo.html`, motor de animación (`timeline.js`), música sintetizada (`music.mjs`), render + encode (`build.mjs`) |
| `assets/` | Tiles de mapa (Esri / HERE / Garmin / OpenStreetMap) y fuentes Inter + Sora |

## Escenas (28 s)

| Tiempo | Escena | Mensaje |
| --- | --- | --- |
| 0.0–3.0 s | Gancho | «¿Dónde está tu entrega ahora mismo?» |
| 3.0–7.0 s | Revelación de producto | «Todo tu despacho en una sola pantalla» |
| 7.0–11.5 s | Rutas | «Arma la ruta y ordena las paradas» |
| 11.5–16.0 s | App del conductor | «Tu conductor navega y cierra cada parada con fotos» |
| 16.0–20.0 s | Monitoreo en vivo | «Mira toda tu flota en movimiento» |
| 20.0–24.0 s | Seguridad | «Tus datos, protegidos por diseño» |
| 24.0–28.0 s | Estado y CTA | «En desarrollo, etapa final» · WhatsApp `+56 9 7192 3505` |

El contenido proviene del repositorio privado del producto; los mockups siguen el
tema real de la aplicación y todas las funciones mostradas están implementadas en
ella. El link público de seguimiento para clientes, todavía sin endpoint, se
anuncia como «muy pronto». El logo es un símbolo de ruta provisional.

## Volver a renderizar

```bash
node video/build.mjs --format=both --fps=30   # ≈ 2 min, requiere Playwright y ffmpeg en tools/
node video/build.mjs --samples=1.5,9.8,26.2   # cuadros de control en video/out/samples/
```

Detalles del pipeline en [`video/README.md`](video/README.md).

## Créditos

- Mapas: © Esri, HERE, Garmin, © OpenStreetMap contributors
- Tipografías: Inter y Sora (Google Fonts, licencia SIL Open Font License)

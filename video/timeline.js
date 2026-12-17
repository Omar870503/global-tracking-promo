/* Deterministic animation timeline for the Global Tracking promo.
   window.__renderAt(t) sets every animated property for time t (seconds, 0..28).
   Works in vertical 9:16 (default) and wide 16:9 (?mode=wide). */
(async function () {
  const qs = new URLSearchParams(location.search);
  const WIDE = qs.get('mode') === 'wide';
  if (WIDE) document.body.classList.add('wide');

  // Durations tuned for comfortable reading (45 s total). Each scene's animation was
  // authored for BASE_DUR seconds, so it is played at k = dur / BASE_DUR to keep the
  // same choreography with slower pacing and a hold at the end of every scene.
  const BASE_DUR = { 1: 3.0, 2: 4.0, 3: 4.5, 4: 4.5, 5: 4.0, 6: 4.0, 7: 4.0 };
  const SCENE_DUR = { 1: 4.5, 2: 7.5, 3: 7.0, 4: 7.0, 5: 6.5, 6: 7.5, 7: 5.0 };
  const SPECS = [];
  (function () {
    let acc = 0;
    for (let n = 1; n <= 7; n++) {
      SPECS.push({ n: n, start: acc, end: acc + SCENE_DUR[n] });
      acc += SCENE_DUR[n];
    }
  })();
  const TOTAL = SPECS[SPECS.length - 1].end;

  // ---------- tile mosaics (same as the storyboard) ----------
  document.querySelectorAll('.mapbox').forEach(function (box) {
    const mx = +(box.dataset.mx || 0), my = +(box.dataset.my || 0);
    const prefix = box.dataset.theme === 'light' ? 'g13_' : 'd13_';
    const inner = document.createElement('div');
    inner.className = 'mapinner';
    inner.style.left = (-mx) + 'px';
    inner.style.top = (-my) + 'px';
    inner.style.width = '1536px';
    inner.style.height = '2048px';
    for (let x = 2485; x <= 2490; x++) {
      for (let y = 4902; y <= 4909; y++) {
        const img = document.createElement('img');
        img.className = 'tile';
        img.src = '../assets/tiles/' + prefix + x + '_' + y + '.jpg';
        img.style.left = ((x - 2485) * 256) + 'px';
        img.style.top = ((y - 4902) * 256) + 'px';
        img.style.maxWidth = 'none';
        inner.appendChild(img);
      }
    }
    box.insertBefore(inner, box.firstChild);
  });

  const stage = document.getElementById('stage');
  const sceneEls = [...document.querySelectorAll('#scenes .scene')];

  // ---------- math helpers ----------
  const clamp = (x, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  const easeOut = (p) => 1 - Math.pow(1 - p, 3);
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };

  const LEN = new Map();
  function pathLen(p) {
    if (!LEN.has(p)) LEN.set(p, p.getTotalLength());
    return LEN.get(p);
  }
  function show(el, p, dist) {
    if (!el) return;
    p = clamp(p);
    const d = dist === undefined ? 40 : dist;
    el.style.opacity = String(p);
    el.style.transform = p >= 1 ? 'none' : 'translateY(' + ((1 - easeOut(p)) * d).toFixed(2) + 'px)';
  }
  function showCenter(el, p, dist) {
    if (!el) return;
    p = clamp(p);
    const d = dist === undefined ? 40 : dist;
    el.style.opacity = String(p);
    el.style.transform = p >= 1 ? 'translateX(-50%)' : 'translateX(-50%) translateY(' + ((1 - easeOut(p)) * d).toFixed(2) + 'px)';
  }
  function chipFade(el, tl) {
    const c = el.querySelector('.chip');
    if (c) c.style.opacity = String(seg(tl, 0.04, 0.42));
  }
  function drawRoute(route, p) {
    const L = pathLen(route);
    route.style.strokeDasharray = String(L);
    route.style.strokeDashoffset = String(L * (1 - p));
  }
  function popStop(stop, p) {
    const q = clamp(p);
    const sc = lerp(0.2, 1, easeOutBack(q));
    stop.style.opacity = String(clamp(q * 2));
    stop.style.transform = 'translate(-50%,-50%) scale(' + sc.toFixed(3) + ')';
  }
  function moveTruck(truck, route, frac, opacity) {
    const L = pathLen(route);
    const pt = route.getPointAtLength(L * clamp(frac));
    truck.style.left = pt.x.toFixed(1) + 'px';
    truck.style.top = pt.y.toFixed(1) + 'px';
    truck.style.opacity = String(clamp(opacity));
  }

  // ================================================================
  // SCENE ANIMATIONS
  // ================================================================
  function scene1(tl, dur, el) {
    chipFade(el, tl);
    const inner = el.querySelector('.mapinner');
    inner.style.transformOrigin = '50% 55%';
    inner.style.transform = 'scale(' + lerp(1.09, 1.0, easeOut(seg(tl, 0, dur))).toFixed(4) + ')';

    const route = el.querySelector('.route');
    drawRoute(route, easeInOut(seg(tl, 0.1, 1.55)));

    [...el.querySelectorAll('.stop')].forEach((s, i) => {
      const at = 0.72 + i * 0.17;
      popStop(s, seg(tl, at, at + 0.42));
    });

    moveTruck(el.querySelector('.truck'), route, 0.15 + 0.55 * easeInOut(seg(tl, 0.8, 2.3)), seg(tl, 0.7, 0.95));

    show(el.querySelector('.s1copy .kicker'), seg(tl, 0.04, 0.4), 26);
    show(el.querySelector('.s1copy .h1'), seg(tl, 0.12, 0.62), 46);

    const label = el.querySelector('.maplabel');
    const lp = seg(tl, 1.1, 1.55);
    label.style.opacity = String(lp);
    label.style.transform = 'translateX(' + ((1 - easeOut(lp)) * 44).toFixed(2) + 'px)';
    const pulse = el.querySelector('.pulse');
    pulse.style.transform = 'scale(' + (1 + 0.22 * Math.sin(tl * 2 * Math.PI * 1.5)).toFixed(3) + ')';

    showCenter(el.querySelector('.footpill'), seg(tl, 1.7, 2.15), 28);
  }

  function scene2(tl, dur, el) {
    chipFade(el, tl);
    show(el.querySelector('.brandrow'), seg(tl, 0.1, 0.5), 26);
    show(el.querySelector('.s2head .h1'), seg(tl, 0.2, 0.68), 40);

    const win = el.querySelector('.window');
    const wp = easeOut(seg(tl, 0.15, 0.8));
    win.style.opacity = String(seg(tl, 0.15, 0.5));
    win.style.transform = 'translateY(' + ((1 - wp) * 90).toFixed(2) + 'px) scale(' + lerp(0.955, 1, wp).toFixed(4) + ')';

    const targets = [128, 96, 6, 9];
    const suffix = ['', '%', '', ''];
    [...el.querySelectorAll('.kpi')].forEach((k, i) => {
      show(k, seg(tl, 0.45 + i * 0.07, 0.88 + i * 0.07), 22);
      const v = k.querySelector('.kpiVal');
      const p = easeOut(seg(tl, 0.55 + i * 0.07, 1.35 + i * 0.07));
      v.textContent = Math.round(targets[i] * p) + suffix[i];
      k.querySelector('.kpiTrend').style.opacity = String(seg(tl, 1.25 + i * 0.05, 1.55 + i * 0.05));
    });

    [...el.querySelectorAll('.sbitem')].forEach((s, i) => {
      show(s, seg(tl, 0.36 + i * 0.055, 0.74 + i * 0.055), 14);
    });

    const route = el.querySelector('.mapcard .route');
    drawRoute(route, easeInOut(seg(tl, 0.8, 1.9)));
    [...el.querySelectorAll('.mapcard .stop')].forEach((s, i) => {
      const at = 1.0 + i * 0.22;
      popStop(s, seg(tl, at, at + 0.4));
    });
    moveTruck(el.querySelector('.mapcard .truck'), route, 0.08 + 0.8 * easeInOut(seg(tl, 1.0, 3.0)), seg(tl, 0.8, 1.05));

    [...el.querySelectorAll('.lrow')].forEach((r, i) => {
      show(r, seg(tl, 0.85 + i * 0.12, 1.27 + i * 0.12), 18);
    });

    const exp = el.querySelector('.expBtn');
    const ep = seg(tl, 1.45, 1.85);
    show(exp, ep, 16);
    if (ep >= 1) {
      const pulse = 0.5 + 0.5 * Math.sin((tl - 1.85) * 5.2);
      exp.style.boxShadow = '0 10px 26px rgba(37,99,235,' + (0.3 + 0.28 * pulse).toFixed(3) + '), 0 0 0 ' + (2 + 6 * pulse).toFixed(1) + 'px rgba(37,99,235,.14)';
    } else {
      exp.style.boxShadow = '';
    }

    showCenter(el.querySelector('.footpill'), seg(tl, 2.0, 2.4), 26);
  }

  let ROW3_H = 116;
  function scene3(tl, dur, el) {
    chipFade(el, tl);
    const inner = el.querySelector('.mapinner');
    inner.style.transformOrigin = '50% 55%';
    inner.style.transform = 'scale(' + lerp(1.07, 1.0, easeOut(seg(tl, 0, dur))).toFixed(4) + ')';

    const route = el.querySelector('.route');
    drawRoute(route, easeInOut(seg(tl, 0.1, 1.6)));
    [...el.querySelectorAll('.stop')].forEach((s, i) => {
      const at = 0.65 + i * 0.15;
      popStop(s, seg(tl, at, at + 0.4));
    });
    moveTruck(el.querySelector('.truck'), route, 0.12 + 0.72 * easeInOut(seg(tl, 0.35, 2.5)), seg(tl, 0.3, 0.55));

    show(el.querySelector('.s3copy .kicker'), seg(tl, 0.05, 0.42), 24);
    show(el.querySelector('.s3copy .h1'), seg(tl, 0.14, 0.62), 44);
    show(el.querySelector('.s3copy .sub'), seg(tl, 0.3, 0.75), 30);

    const card = el.querySelector('.reordercard');
    show(card, seg(tl, 1.35, 1.85), 110);

    const rows = [...el.querySelectorAll('.rrow')];
    rows.forEach((r, i) => show(r, seg(tl, 1.55 + i * 0.12, 1.92 + i * 0.12), 18));

    // drag reorder: the lifted row crosses above an opaque background so the two
    // texts never show through each other; the displaced row slides down.
    const g = easeInOut(seg(tl, 2.42, 2.86));
    const swing = Math.sin(Math.PI * clamp(g));
    const lift = 1 + 0.03 * swing;
    rows[1].style.transform = 'translate(' + (-10 * swing).toFixed(2) + 'px,' + (-ROW3_H * g).toFixed(2) + 'px) scale(' + lift.toFixed(4) + ')';
    rows[0].style.transform = 'translateY(' + (ROW3_H * g).toFixed(2) + 'px)';
    rows[1].style.zIndex = '3';
    rows[0].style.zIndex = '1';
    rows[1].style.background = g < 1 ? '#0d1728' : '';
    rows[1].style.borderColor = g > 0 && g < 1 ? 'rgba(34,211,238,.55)' : '';
    rows[1].style.boxShadow = '0 22px 46px rgba(0,0,0,.55)';
    const swapped = tl > 2.88;
    if (swapped) { rows[1].classList.add('first'); rows[0].classList.remove('first'); }
    rows[1].querySelector('.rnum').textContent = swapped ? '3' : '4';
    rows[0].querySelector('.rnum').textContent = swapped ? '4' : '3';
    el.querySelector('.rcHint').style.opacity = String(seg(tl, 2.75, 3.05));
  }

  function scene4(tl, dur, el) {
    chipFade(el, tl);
    show(el.querySelector('.s4copy .kicker'), seg(tl, 0.06, 0.44), 24);
    show(el.querySelector('.s4copy .h1'), seg(tl, 0.14, 0.62), 42);

    [...el.querySelectorAll('.fchip')].forEach((c, i) => {
      const p = seg(tl, 0.45 + i * 0.22, 0.87 + i * 0.22);
      c.style.opacity = String(clamp(p));
      c.style.transform = 'translateX(' + (-(1 - easeOut(p)) * 46).toFixed(2) + 'px)';
    });

    const phone = el.querySelector('.phone');
    const pp = easeOut(seg(tl, 0.1, 0.8));
    phone.style.opacity = String(seg(tl, 0.1, 0.48));
    phone.style.transform = 'translate(' + ((1 - pp) * 70).toFixed(2) + 'px,' + ((1 - pp) * 30).toFixed(2) + 'px) rotate(' + ((1 - pp) * 4).toFixed(2) + 'deg)';

    el.querySelector('.prog span').style.width = lerp(0, 38, easeOut(seg(tl, 0.8, 1.85))).toFixed(2) + '%';

    const ghost = el.querySelector('.btn.ghost');
    const gp = clamp((tl - 1.6) / 0.95);
    const ring = Math.sin(Math.PI * gp);
    ghost.style.boxShadow = ring > 0.01 ? '0 0 0 ' + (5 * ring).toFixed(1) + 'px rgba(37,99,235,.28)' : '';
    ghost.style.transform = ring > 0.01 ? 'scale(' + (1 + 0.035 * ring).toFixed(4) + ')' : 'none';

    const ev = el.querySelector('.evCard');
    show(ev, seg(tl, 1.95, 2.38), 24);
    el.querySelector('.evTag').style.opacity = String(seg(tl, 2.15, 2.48));

    const done = el.querySelector('.evDone');
    const dp = seg(tl, 2.45, 2.9);
    done.style.opacity = String(clamp(dp));
    done.style.transform = 'scale(' + lerp(0.82, 1, easeOutBack(clamp(dp))).toFixed(4) + ')';

    show(el.querySelector('.botnav'), seg(tl, 0.9, 1.32), 16);
  }

  function scene5(tl, dur, el) {
    chipFade(el, tl);
    const inner = el.querySelector('.mapinner');
    inner.style.transformOrigin = '50% 55%';
    inner.style.transform = 'scale(' + lerp(1.07, 1.0, easeOut(seg(tl, 0, dur))).toFixed(4) + ')';

    const routes = [...el.querySelectorAll('.route')]; // markup order: B, C, A
    drawRoute(routes[0], easeInOut(seg(tl, 0.35, 1.5)));
    drawRoute(routes[1], easeInOut(seg(tl, 0.55, 1.7)));
    drawRoute(routes[2], easeInOut(seg(tl, 0.15, 1.3)));

    const stopTimes = [0.45, 0.6, 1.0, 1.25, 0.7, 1.2, 0.85, 1.4];
    [...el.querySelectorAll('.stop')].forEach((s, i) => {
      const at = stopTimes[i] === undefined ? 1.0 : stopTimes[i];
      popStop(s, seg(tl, at, at + 0.4));
    });

    const trucks = [...el.querySelectorAll('.truck')]; // A, B, C
    const mapT = [
      { ri: 2, from: 0.35, to: 3.6 },
      { ri: 0, from: 0.5, to: 3.6 },
      { ri: 1, from: 0.65, to: 3.6 },
    ];
    trucks.forEach((tr, i) => {
      const m = mapT[i];
      const p = easeInOut(seg(tl, m.from, m.to));
      moveTruck(tr, routes[m.ri], 0.04 + 0.92 * p, seg(tl, m.from, m.from + 0.3));
    });

    show(el.querySelector('.s5copy .kicker'), seg(tl, 0.05, 0.42), 24);
    show(el.querySelector('.s5copy .h1'), seg(tl, 0.14, 0.62), 42);
    show(el.querySelector('.s5copy .sub'), seg(tl, 0.3, 0.75), 30);

    [...el.querySelectorAll('.fleet')].forEach((f, i) => {
      show(f, seg(tl, 0.9 + i * 0.14, 1.32 + i * 0.14), 18);
    });

    show(el.querySelector('.playcard'), seg(tl, 1.3, 1.78), 90);
    const pct = lerp(18, 82, easeInOut(seg(tl, 1.85, 3.75)));
    const trackFill = el.querySelector('.trackFill');
    const knob = el.querySelector('.knob');
    if (trackFill) trackFill.style.width = pct.toFixed(2) + '%';
    if (knob) knob.style.left = pct.toFixed(2) + '%';
  }

  function scene6(tl, dur, el) {
    chipFade(el, tl);
    show(el.querySelector('.s6copy .kicker'), seg(tl, 0.05, 0.42), 22);
    show(el.querySelector('.s6copy .h1'), seg(tl, 0.13, 0.62), 42);
    show(el.querySelector('.s6copy .sub'), seg(tl, 0.28, 0.72), 28);

    const sw = el.querySelector('.shieldWrap');
    const sp = clamp(seg(tl, 0.15, 0.78));
    sw.style.opacity = String(clamp(sp * 1.6));
    sw.style.transform = 'translateX(-50%) scale(' + lerp(0.55, 1, easeOutBack(sp)).toFixed(4) + ')';

    const r1 = el.querySelector('.ring.r1'), r2 = el.querySelector('.ring.r2');
    r1.style.transform = 'scale(' + (1 + 0.09 * (0.5 + 0.5 * Math.sin(tl * 2 * Math.PI * 0.55))).toFixed(4) + ')';
    r2.style.transform = 'scale(' + (1 + 0.12 * (0.5 + 0.5 * Math.sin(tl * 2 * Math.PI * 0.55 + 1.4))).toFixed(4) + ')';
    el.querySelector('.shieldGlow').style.opacity = (0.72 + 0.28 * Math.sin(tl * 2 * Math.PI * 0.8)).toFixed(3);

    [...el.querySelectorAll('.secCard')].forEach((c, i) => {
      show(c, seg(tl, 0.85 + i * 0.22, 1.3 + i * 0.22), 34);
    });
  }

  function ensureShine(cta) {
    if (cta.querySelector('.shine')) return;
    const s = document.createElement('div');
    s.className = 'shine';
    cta.appendChild(s);
  }

  function scene7(tl, dur, el, root) {
    chipFade(el, tl);
    const cta = root.querySelector('.cta');
    if (cta) ensureShine(cta);

    const mark = root.querySelector('.s7mark');
    const mp = clamp(seg(tl, 0.1, 0.62));
    mark.style.opacity = String(clamp(mp * 1.6));
    mark.style.transform = 'scale(' + lerp(0.5, 1, easeOutBack(mp)).toFixed(4) + ')';

    show(root.querySelector('.s7name'), seg(tl, 0.28, 0.72), 30);
    show(root.querySelector('.s7tag'), seg(tl, 0.42, 0.86), 26);
    [...root.querySelectorAll('.s7pill')].forEach((p, i) => {
      show(p, seg(tl, 0.55 + i * 0.09, 0.9 + i * 0.09), 16);
    });

    const badge = root.querySelector('.devbadge');
    const bp = clamp(seg(tl, 0.8, 1.26));
    badge.style.opacity = String(clamp(bp * 1.5));
    badge.style.transform = 'scale(' + lerp(0.82, 1, easeOutBack(bp)).toFixed(4) + ')';

    show(root.querySelector('.s7line'), seg(tl, 1.0, 1.42), 24);
    show(root.querySelector('.roadmap'), seg(tl, 1.15, 1.58), 24);

    const cp = clamp(seg(tl, 1.4, 1.95));
    const beat = tl > 1.95 ? 1 + 0.028 * Math.sin((tl - 1.95) * 5.6) : 1;
    cta.style.opacity = String(clamp(cp * 1.6));
    cta.style.transform = 'scale(' + (lerp(0.85, 1, easeOutBack(cp)) * beat).toFixed(4) + ')';
    const sweep = tl > 1.9 ? (((tl - 1.9) % 1.5) / 1.5) : -1;
    cta.style.setProperty('--sx', (sweep < 0 ? -260 : lerp(-220, 760, sweep)).toFixed(1) + 'px');

    show(root.querySelector('.ctaSmall'), seg(tl, 1.75, 2.15), 18);
    show(root.querySelector('.s7foot'), seg(tl, 2.0, 2.42), 14);
  }

  const SCENE_FN = { 1: scene1, 2: scene2, 3: scene3, 4: scene4, 5: scene5, 6: scene6, 7: scene7 };

  // ================================================================
  // WIDE 16:9 LEFT COLUMN
  // ================================================================
  const WIDE_COPY = {
    1: { kicker: 'Logística en tiempo real', sub: 'Cada camión. Cada ruta. En vivo.' },
    2: { kicker: 'Plataforma web', sub: 'Pedidos desde Excel/SAP importados automáticamente. KPIs, rutas y mapa en una sola pantalla.' },
    3: { kicker: 'Planificación de rutas', sub: 'Secuencia sugerida automáticamente. Reordena con un toque.' },
    4: { kicker: 'App del conductor', sub: 'Su ruta del día, llegada por geocerca y evidencia fotográfica.' },
    5: { kicker: 'Monitoreo en vivo', sub: 'Mapa en vivo con todas las rutas. Y repetición del recorrido de cada camión.' },
    6: { kicker: 'Seguridad', sub: 'Controles en cada capa: acceso, sesión, datos y evidencia.' },
  };

  let widel = null, badgeEl = null;
  if (WIDE) {
    widel = document.createElement('div');
    widel.id = 'widel';
    stage.appendChild(widel);
    badgeEl = document.createElement('div');
    badgeEl.className = 'wl-badge';
    badgeEl.innerHTML = '<i></i>En desarrollo · etapa final';
    stage.appendChild(badgeEl);
  }

  function applyWideCopy(idx) {
    const spec = SPECS[idx], el = sceneEls[idx];
    if (spec.n === 7) {
      if (!widel.classList.contains('s7')) {
        const w = el.querySelector('.s7wrap');
        widel.innerHTML = '';
        widel.classList.remove('s7');
        widel.appendChild(w);
        widel.classList.add('s7');
      }
      return;
    }
    widel.classList.remove('s7');
    const k = el.querySelector('.kicker'), h = el.querySelector('.h1'), s = el.querySelector('.sub');
    const c = WIDE_COPY[spec.n] || {};
    widel.innerHTML = '<div class="wl-kicker"></div><div class="wl-h1"></div><div class="wl-sub"></div>';
    widel.querySelector('.wl-kicker').textContent = k ? k.textContent : (c.kicker || '');
    widel.querySelector('.wl-h1').innerHTML = h ? h.innerHTML : '';
    widel.querySelector('.wl-sub').textContent = s ? s.textContent : (c.sub || '');
  }

  function animateWideCopy(tl) {
    const wk = widel.querySelector('.wl-kicker');
    const wh = widel.querySelector('.wl-h1');
    const ws = widel.querySelector('.wl-sub');
    if (wk) {
      wk.style.opacity = String(seg(tl, 0.08, 0.45));
      wk.style.transform = 'translateY(' + ((1 - easeOut(seg(tl, 0.08, 0.5))) * 20).toFixed(2) + 'px)';
    }
    if (wh) show(wh, seg(tl, 0.18, 0.62), 40);
    if (ws) show(ws, seg(tl, 0.34, 0.78), 26);
    if (badgeEl) badgeEl.style.opacity = String(seg(tl, 0.05, 0.5));
  }

  // ================================================================
  // RENDER ONE FRAME
  // ================================================================
  let lastIdx = -1;
  function renderAt(t) {
    t = clamp(t, 0, TOTAL - 0.0001);
    let idx = SPECS.findIndex((s) => t >= s.start && t < s.end);
    if (idx < 0) idx = SPECS.length - 1;
    const spec = SPECS[idx];
    const tl = t - spec.start;
    const dur = spec.end - spec.start;

    sceneEls.forEach((el, i) => {
      let visible = i === idx;
      if (visible && WIDE && spec.n === 7) visible = false;
      el.style.display = visible ? 'block' : 'none';
    });

    if (WIDE && idx !== lastIdx) applyWideCopy(idx);

    const el = sceneEls[idx];
    const root = WIDE && spec.n === 7 ? widel : el;
    const k = dur / BASE_DUR[spec.n];
    const ta = tl * k;
    SCENE_FN[spec.n](ta, dur * k, el, root);
    if (WIDE && spec.n !== 7) animateWideCopy(ta);
    lastIdx = idx;

    const fin = 1 - seg(t, spec.start, spec.start + 0.18);
    const fout = seg(t, spec.end - 0.16, spec.end);
    let o = Math.max(fin, fout);
    if (t > TOTAL - 0.95) o = Math.max(o, seg(t, TOTAL - 0.95, TOTAL - 0.05));
    document.getElementById('fade').style.opacity = o.toFixed(3);
  }

  window.__TOTAL = TOTAL;
  window.__renderAt = renderAt;

  window.__ready = (async function () {
    await document.fonts.ready;
    sceneEls.forEach((el) => { el.style.display = 'block'; });
    const pending = [...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }));
    await Promise.all(pending);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    document.querySelectorAll('.route').forEach((p) => { LEN.set(p, p.getTotalLength()); });
    // offsetHeight is layout px: unaffected by the 16:9 scene scale, unlike getBoundingClientRect()
    const r3 = sceneEls[2].querySelectorAll('.rrow');
    if (r3.length >= 2) ROW3_H = r3[0].offsetHeight + 12;
    lastIdx = -1;
    renderAt(0);
    return true;
  })();
})();

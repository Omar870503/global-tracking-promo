// Synthesizes the 28 s soundtrack (synth pad + arpeggio + bass + drums + riser)
// into a stereo 48 kHz 16-bit WAV. Pure math, no dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 48000;
const DUR = 45;
const N = SR * DUR;

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function renderMusic(outPath) {
  const L = new Float32Array(N);
  const R = new Float32Array(N);

  function mix(i, v, pan) {
    if (i < 0 || i >= N) return;
    const l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
    L[i] += v * l;
    R[i] += v * r;
  }

  // ---------- instruments ----------
  function pad(t0, dur, notes, amp) {
    const start = Math.floor(t0 * SR), len = Math.floor(dur * SR);
    for (const m of notes) {
      const f = midi(m);
      for (let k = 1; k <= 5; k++) {
        const h = Math.pow(1 / k, 1.7);
        for (const det of [-0.0025, 0.0025]) {
          const w = 2 * Math.PI * f * k * (1 + det) / SR;
          const ph = det * 10;
          for (let i = 0; i < len; i++) {
            const t = i / SR;
            let env = 1;
            if (t < 0.6) env = t / 0.6;
            else if (t > dur - 0.9) env = Math.max(0, (dur - t) / 0.9);
            mix(start + i, Math.sin(w * i + ph) * h * amp * env * 0.5, det < 0 ? -0.55 : 0.55);
          }
        }
      }
    }
  }

  function pluck(t0, m, amp, pan) {
    const f = midi(m), start = Math.floor(t0 * SR), len = Math.floor(0.55 * SR);
    const w1 = 2 * Math.PI * f / SR, w2 = w1 * 2, w3 = w1 * 3;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const env = Math.exp(-t / 0.12);
      const v = (Math.sin(w1 * i) + 0.32 * Math.sin(w2 * i) + 0.13 * Math.sin(w3 * i)) * amp * env;
      mix(start + i, v, pan);
    }
  }

  function bass(t0, m, dur, amp) {
    const f = midi(m), start = Math.floor(t0 * SR), len = Math.floor(dur * SR);
    const w1 = 2 * Math.PI * f / SR, w2 = w1 * 2;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      let env = Math.min(1, t / 0.012) * Math.exp(-t / 0.9);
      if (t > dur - 0.06) env *= Math.max(0, (dur - t) / 0.06);
      mix(start + i, (Math.sin(w1 * i) + 0.25 * Math.sin(w2 * i)) * amp * env, 0);
    }
  }

  function kick(t0, amp) {
    const start = Math.floor(t0 * SR), len = Math.floor(0.34 * SR);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const f = 48 + 92 * Math.exp(-t / 0.035);
      ph += 2 * Math.PI * f / SR;
      const env = Math.exp(-t / 0.11);
      mix(start + i, Math.sin(ph) * amp * env, 0);
    }
  }

  let noiseSeed = 1234567;
  function rnd() {
    noiseSeed = (noiseSeed * 1664525 + 1013904223) >>> 0;
    return noiseSeed / 2147483648 - 1;
  }

  function hat(t0, amp, pan, decay) {
    const start = Math.floor(t0 * SR), len = Math.floor(0.09 * SR);
    let prev = 0;
    const d = decay || 0.018;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const n = rnd();
      const hp = n - prev; // crude high-pass
      prev = n;
      mix(start + i, hp * amp * Math.exp(-t / d), pan);
    }
  }

  function riser(t0, dur, amp) {
    const start = Math.floor(t0 * SR), len = Math.floor(dur * SR);
    let prev = 0;
    const w = 2 * Math.PI * (200 + 3200 * 0.5) / SR;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const t = i / SR;
      const n = rnd() - prev;
      prev = n;
      // sweeping one-pole lowpass that opens up
      const a = 0.02 + 0.35 * p;
      lp += a * (n - lp);
      const env = Math.pow(p, 2.2);
      mix(start + i, (lp * 0.8 + 0.25 * Math.sin(w * i * (1 + p))) * amp * env, Math.sin(p * 9) * 0.4);
    }
  }

  // ---------- arrangement ----------
  const BARS = [
    { root: 45, notes: [57, 60, 64, 69], arp: [69, 72, 76, 81] }, // Am
    { root: 41, notes: [53, 57, 60, 65], arp: [65, 69, 72, 77] }, // F
    { root: 36, notes: [48, 52, 55, 60], arp: [72, 76, 79, 84] }, // C
    { root: 43, notes: [55, 59, 62, 67], arp: [67, 71, 74, 79] }, // G
  ];
  const BAR = 2.5;      // 96 bpm, 4 beats
  const BEAT = 0.625;
  const EIGHTH = 0.3125;

  const GROOVE_START = 4.0;
  const GROOVE_END = 42.0;

  for (let b = 0; b * BAR < DUR - 0.8; b++) {
    const t0 = b * BAR;
    const ch = BARS[b % BARS.length];
    const chordDur = Math.min(BAR + 0.9, DUR - t0 - 0.05);
    pad(t0, chordDur, ch.notes, 0.085);

    const arpPattern = b % 2 === 0 ? [0, 1, 2, 3, 2, 1, 0, 2] : [3, 2, 1, 0, 1, 2, 3, 1];
    for (let e = 0; e < 8; e++) {
      const te = t0 + e * EIGHTH;
      if (te > GROOVE_END + 0.4) break;
      const introQuiet = te < 1.6 ? 0.55 : 1;
      pluck(te, ch.arp[arpPattern[e]], 0.085 * introQuiet, e % 2 ? 0.45 : -0.45);
    }
  }

  // bass + kick + hats
  for (let t = GROOVE_START; t < GROOVE_END; t += BEAT) {
    const b = Math.floor(t / BAR);
    const ch = BARS[b % BARS.length];
    const beatInBar = Math.round((t - b * BAR) / BEAT);
    if (beatInBar === 0 || beatInBar === 2) bass(t, ch.root, 0.55, 0.34);
    kick(t, 0.46);
  }
  for (let t = GROOVE_START + 4.0; t < GROOVE_END; t += EIGHTH) {
    const off = Math.abs(((t - GROOVE_START) / EIGHTH) % 2 - 1) < 0.01;
    hat(t, off ? 0.075 : 0.05, off ? 0.35 : -0.3, off ? 0.03 : 0.016);
  }

  // final chord + riser
  riser(40.6, 2.6, 0.12);
  pad(42.9, 2.05, [45, 57, 64, 69, 71], 0.1);
  kick(43.1, 0.4);
  bass(43.1, 45, 1.3, 0.3);
  pluck(43.1, 76, 0.12, -0.3);
  pluck(43.4, 81, 0.1, 0.3);

  // ---------- master ----------
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    let g = 1;
    if (t < 0.02) g = t / 0.02;
    if (t > DUR - 1.4) g = Math.max(0, 1 - (t - (DUR - 1.4)) / 1.4);
    L[i] = Math.tanh(L[i] * 1.15) * g;
    R[i] = Math.tanh(R[i] * 1.15) * g;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const norm = 0.86 / (peak || 1);
  for (let i = 0; i < N; i++) { L[i] *= norm; R[i] *= norm; }

  // ---------- WAV ----------
  const bytes = 44 + N * 4;
  const buf = Buffer.alloc(bytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(bytes - 8, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);            // PCM
  buf.writeUInt16LE(2, 22);            // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(N * 4, 40);
  let o = 44;
  for (let i = 0; i < N; i++) {
    let l = Math.round(L[i] * 32767);
    let r = Math.round(R[i] * 32767);
    l = Math.max(-32768, Math.min(32767, l));
    r = Math.max(-32768, Math.min(32767, r));
    buf.writeInt16LE(l, o); o += 2;
    buf.writeInt16LE(r, o); o += 2;
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
  return { outPath, bytes, peak, seconds: DUR };
}

if (process.argv[1] && import.meta.url === new URL('file:///' + process.argv[1].replace(/\\/g, '/')).href) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const r = renderMusic(path.join(here, 'out', 'music.wav'));
  console.log('wrote', r.outPath, r.bytes, 'bytes');
}

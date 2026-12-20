// Numeric analysis of a mono WAV rendered by tools/audio/capture.mjs.
import { readFileSync } from 'node:fs';

export function readWav(path) {
  const b = readFileSync(path);
  const rate = b.readUInt32LE(24);
  const n = (b.length - 44) / 2;
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = b.readInt16LE(44 + i * 2) / 32767;
  return { rate, x };
}

const db = (v) => (v > 0 ? 20 * Math.log10(v) : -Infinity);

export function analyse({ rate, x }, { windowMs = 1, from = 0, to = x.length / rate } = {}) {
  const a = Math.floor(from * rate);
  const z = Math.min(x.length, Math.floor(to * rate));
  let peak = 0,
    sum = 0,
    sq = 0,
    clipped = 0,
    maxStep = 0;
  for (let i = a; i < z; i++) {
    const v = x[i];
    peak = Math.max(peak, Math.abs(v));
    sum += v;
    sq += v * v;
    if (Math.abs(v) >= 0.999) clipped++;
    if (i > a) maxStep = Math.max(maxStep, Math.abs(v - x[i - 1]));
  }
  const n = z - a;
  const w = Math.max(1, Math.round((windowMs / 1000) * rate));
  const env = [];
  for (let i = a; i + w <= z; i += w) {
    let s = 0;
    for (let j = i; j < i + w; j++) s += x[j] * x[j];
    env.push(Math.sqrt(s / w));
  }
  const floor = 0.002;
  // abrupt = amplitude envelope that crosses between silent and sounding inside one window
  let abrupt = 0,
    gaps = [],
    gapStart = null;
  for (let i = 1; i < env.length; i++) {
    const lo = Math.min(env[i], env[i - 1]),
      hi = Math.max(env[i], env[i - 1]);
    if (hi > 0.02 && lo < hi * 0.1) abrupt++;
    const silent = env[i] < floor;
    if (silent && gapStart === null) gapStart = i;
    if (!silent && gapStart !== null) {
      gaps.push([gapStart * windowMs, (i - gapStart) * windowMs]);
      gapStart = null;
    }
  }
  return {
    seconds: +(n / rate).toFixed(3),
    peak: +peak.toFixed(4),
    peakDb: +db(peak).toFixed(1),
    rmsDb: +db(Math.sqrt(sq / n)).toFixed(1),
    dc: +(sum / n).toFixed(5),
    clipped,
    maxSampleStep: +maxStep.toFixed(4),
    abruptEdges: abrupt,
    gapsOver10ms: gaps.filter(([, d]) => d >= 10).length,
    longestGapMs: gaps.reduce((m, [, d]) => Math.max(m, d), 0),
  };
}

/** RMS in dBFS of the band between two frequencies (cascaded one-pole high and low pass, 2 stages each). */
export function bandDb({ rate, x }, lo, hi, from = 0, to = x.length / rate) {
  const hpA = Math.exp((-2 * Math.PI * lo) / rate);
  const lpA = Math.exp((-2 * Math.PI * hi) / rate);
  let l1 = 0,
    l2 = 0,
    h1 = 0,
    h2 = 0,
    p = 0,
    sq = 0,
    n = 0;
  for (let i = 0; i < x.length; i++) {
    l1 = (1 - lpA) * x[i] + lpA * l1;
    l2 = (1 - lpA) * l1 + lpA * l2;
    h1 = (1 - hpA) * l2 + hpA * h1;
    h2 = (1 - hpA) * h1 + hpA * h2;
    const v = l2 - h2;
    if (i >= from * rate && i < to * rate) {
      sq += v * v;
      n++;
    }
    p = v;
  }
  return +(20 * Math.log10(Math.sqrt(sq / n) || 1e-9)).toFixed(1);
}

/** Autocorrelation pitch track (Hz per hop) for monophonic material. */
export function pitchTrack(
  { rate, x },
  { hopMs = 20, from = 0, to = x.length / rate, low = 60, high = 2000 } = {},
) {
  const hop = Math.round((hopMs / 1000) * rate),
    win = Math.round(rate / low) * 3;
  const out = [];
  for (let i = Math.floor(from * rate); i + win < Math.min(x.length, to * rate); i += hop) {
    let e = 0;
    for (let j = 0; j < win; j++) e += x[i + j] ** 2;
    if (Math.sqrt(e / win) < 0.003) {
      out.push([i / rate, 0, 0]);
      continue;
    }
    let best = 0,
      lag = 0;
    const minL = Math.floor(rate / high),
      maxL = Math.floor(rate / low);
    const r0 = e;
    const r = [];
    for (let l = minL; l <= maxL; l++) {
      let s = 0;
      for (let j = 0; j + l < win; j++) s += x[i + j] * x[i + j + l];
      r[l] = s;
    }
    for (let l = minL + 1; l < maxL; l++)
      if (
        r[l] > r[l - 1] &&
        r[l] >= r[l + 1] &&
        r[l] > best * 1.0 &&
        r[l] > 0.5 * r0 * (1 - l / win)
      ) {
        if (r[l] > best * 1.05) {
          best = r[l];
          lag = l;
        }
        if (best > 0.9 * r0 * (1 - l / win)) break;
      }
    out.push([i / rate, lag ? rate / lag : 0, best / r0]);
  }
  return out;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  console.log(JSON.stringify(analyse(readWav(process.argv[2])), null, 1));
}

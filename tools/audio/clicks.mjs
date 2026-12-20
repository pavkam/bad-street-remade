// Largest sample-to-sample step of a gated sine capture (tools/audio/capture.mjs gate): a click shows
// as a step far above the sine's own slope. Usage: node tools/audio/clicks.mjs <wav>
import { readWav } from './analyze.mjs';

const { rate, x } = readWav(process.argv[2]);
let max = 0,
  peak = 0;
for (let i = 1; i < x.length; i++) {
  max = Math.max(max, Math.abs(x[i] - x[i - 1]));
  peak = Math.max(peak, Math.abs(x[i]));
}
console.log(
  JSON.stringify({
    peak: +peak.toFixed(4),
    maxStep: +max.toFixed(5),
    sineSlopeLimit: +(((2 * Math.PI * 520) / rate) * peak).toFixed(5),
    clickRatio: +(max / (((2 * Math.PI * 520) / rate) * peak)).toFixed(2),
  }),
);

// Level swing of a capture: standard deviation of the 27.8 ms (one tick) RMS in dB over sounding ticks.
import { readWav } from './analyze.mjs';

const [path, from = '0.6'] = process.argv.slice(2);
const { rate, x } = readWav(path);
const w = Math.round(rate * 0.0278);
const db = [];
for (let i = Math.floor(Number(from) * rate); i + w < x.length; i += w) {
  let s = 0;
  for (let j = i; j < i + w; j++) s += x[j] * x[j];
  const r = Math.sqrt(s / w);
  if (r > 0.003) db.push(20 * Math.log10(r));
}
const mean = db.reduce((a, b) => a + b, 0) / db.length;
const sd = Math.sqrt(db.reduce((a, b) => a + (b - mean) ** 2, 0) / db.length);
console.log(
  JSON.stringify({
    ticks: db.length,
    meanDb: +mean.toFixed(1),
    swingSdDb: +sd.toFixed(2),
    minDb: +Math.min(...db).toFixed(1),
    maxDb: +Math.max(...db).toFixed(1),
  }),
);

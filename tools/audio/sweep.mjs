// Pitch smoothness of a sweep capture: instantaneous frequency from sine zero crossings,
// reported as the largest jump between neighbouring half cycles, in cents. Usage: node tools/audio/sweep.mjs <wav>
import { readWav } from './analyze.mjs';

const { rate, x } = readWav(process.argv[2]);
const crossings = [];
for (let i = 1; i < x.length; i++) {
  if (x[i - 1] < 0 && x[i] >= 0) crossings.push(i - 1 + -x[i - 1] / (x[i] - x[i - 1]));
}
const hz = [];
for (let i = 1; i < crossings.length; i++) {
  const f = rate / (crossings[i] - crossings[i - 1]);
  if (f > 250 && f < 3000) hz.push(f);
}
const cents = [];
for (let i = 1; i < hz.length; i++)
  if (Math.abs(1200 * Math.log2(hz[i] / hz[i - 1])) < 400)
    cents.push(Math.abs(1200 * Math.log2(hz[i] / hz[i - 1])));
console.log(
  JSON.stringify({
    cycles: hz.length,
    maxJumpCents: +Math.max(...cents).toFixed(1),
    jumpsOver20: cents.filter((c) => c > 20).length,
  }),
);

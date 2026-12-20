// Print a note-level pitch track of a WAV stretch. Usage: node tools/audio/pitch.mjs <wav> <from> <to> [hopMs]
import { pitchTrack, readWav } from './analyze.mjs';

const [path, from, to, hop = '10'] = process.argv.slice(2);
const track = pitchTrack(readWav(path), {
  from: Number(from),
  to: Number(to),
  hopMs: Number(hop),
  low: 50,
  high: 1500,
});
const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const name = (hz) => {
  const n = Math.round(12 * Math.log2(hz / 440) + 69);
  return names[n % 12] + (Math.floor(n / 12) - 1);
};
const runs = [];
for (const [t, hz] of track) {
  const label = hz ? name(hz) : '-';
  const last = runs.at(-1);
  if (last && last.label === label) last.end = t;
  else runs.push({ label, start: t, end: t });
}
console.log(
  runs
    .filter((r) => r.end - r.start >= 0.02 || r.label === '-')
    .map(
      (r) =>
        r.start.toFixed(2) + ' ' + r.label + ' ' + ((r.end - r.start) * 1000).toFixed(0) + 'ms',
    )
    .join('\n'),
);

// Level in dBFS of the sub-100 Hz, bass, mid and treble bands. Usage: node tools/audio/bands.mjs <wav> [from] [to]
import { bandDb, readWav } from './analyze.mjs';

const [path, from, to] = process.argv.slice(2);
const wav = readWav(path);
const bands = {
  '30-100': [30, 100],
  '100-300': [100, 300],
  '300-1k': [300, 1000],
  '1k-4k': [1000, 4000],
  '4k-8k': [4000, 8000],
  '8k-16k': [8000, 16000],
};
console.log(
  JSON.stringify(
    Object.fromEntries(
      Object.entries(bands).map(([name, [lo, hi]]) => [
        name,
        bandDb(wav, lo, hi, Number(from ?? 0), Number(to ?? wav.x.length / wav.rate)),
      ]),
    ),
  ),
);

// Print one analysis row per WAV in a folder: node tools/audio/table.mjs <dir> [fromSeconds]
import { readdirSync } from 'node:fs';
import { analyse, readWav } from './analyze.mjs';

const [dir, from = '0'] = process.argv.slice(2);
console.log('name'.padEnd(20), 'peakDb rmsDb clipped abrupt maxStep gaps>10ms longestGap');
for (const file of readdirSync(dir)
  .filter((f) => f.endsWith('.wav'))
  .sort()) {
  const a = analyse(readWav(dir + '/' + file), { from: Number(from) });
  console.log(
    file.replace('.wav', '').padEnd(20),
    a.peakDb,
    a.rmsDb,
    a.clipped,
    a.abruptEdges,
    a.maxSampleStep,
    a.gapsOver10ms,
    a.longestGapMs,
  );
}

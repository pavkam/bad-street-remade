import { readFileSync } from 'node:fs';
const dir = new URL('./', import.meta.url);
const read = (name) => JSON.parse(readFileSync(new URL('measure-' + name + '.json', dir), 'utf8'));
const base = read('none');
const baseErrors = Object.entries(base).filter(([, t]) => t.error || t.firstMismatch);
console.log('uncut: ' + Object.keys(base).length + ' tapes, ' + baseErrors.length + ' with an error or a random mismatch', baseErrors.slice(0, 3).map(([id, t]) => id + ' ' + (t.error ?? JSON.stringify(t.firstMismatch))));
for (const name of process.argv.slice(2)) {
  const run = read(name);
  let moved = 0, play = 0, poseOnly = 0, randomMoved = 0, endMoved = 0, errors = 0, places = 0;
  const share = [];
  const detail = [];
  for (const [id, was] of Object.entries(base)) {
    const now = run[id];
    const length = Math.max(was.frames.length, now.frames.length);
    let firstPlay = -1, playFrames = 0, poseFrames = 0, placeFrames = 0;
    for (let f = 0; f < length; f++) {
      const a = was.frames[f], b = now.frames[f];
      if (!a || !b || a[0] !== b[0]) { playFrames++; if (firstPlay < 0) firstPlay = f + 1; }
      else if (a[1] !== b[1]) poseFrames++;
      if (!a || !b || a[2] !== b[2]) placeFrames++;
    }
    const randomSame = !now.firstMismatch && now.draws === was.draws;
    const endSame = JSON.stringify(now.end) === JSON.stringify(was.end);
    if (now.error) errors++;
    if (playFrames || poseFrames) moved++;
    if (playFrames) { play++; share.push(playFrames / length); }
    else if (poseFrames) poseOnly++;
    if (placeFrames) places++;
    if (!randomSame) randomMoved++;
    if (!endSame) endMoved++;
    if (playFrames || poseFrames) detail.push(id + ': play ' + playFrames + '/' + length + ' from ' + firstPlay + ', pose-only ' + poseFrames + (randomSame ? '' : ', random at frame ' + (now.firstMismatch?.frame ?? 'count')) + (endSame ? '' : ', END ' + JSON.stringify(now.end) + ' was ' + JSON.stringify(was.end)) + (now.error ? ', ERROR ' + now.error : ''));
  }
  share.sort((a, b) => a - b);
  console.log('\n' + name + ': moved ' + moved + ' (pose only ' + poseOnly + ', play ' + play + '), random requests differ in ' + randomMoved + ', ending differs in ' + endMoved + ', errors ' + errors + ', places differ in ' + places + (share.length ? ', median share of frames that differ ' + Math.round(100 * share[Math.floor(share.length / 2)]) + '%' : ''));
  if (process.env.DETAIL) console.log(detail.slice(0, Number(process.env.DETAIL)).join('\n'));
}

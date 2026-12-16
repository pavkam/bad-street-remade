// Proof for docs/removed-actor-routines.md ("motionHeading and motionRate are one signed motionSpeed"):
// the largest speed times hold over every frame with a motion in a built tree.
//   node tools/proofs/motion-scan.mjs <repository root>

import { readdirSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const root = process.argv[2] + '/dist/game';
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    const p = d + '/' + f;
    statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') && files.push(p);
  }
})(root);
const found = [];
const seen = new Set();
function visit(v, path, file) {
  if (!v || typeof v !== 'object' || seen.has(v)) return;
  seen.add(v);
  if (typeof v.hold === 'number' && v.motion && typeof v.motion === 'object' && 'speed' in v.motion)
    found.push({
      path: file.replace(root, '') + ':' + path,
      speed: v.motion.speed,
      hold: v.hold,
      product: Math.abs(v.motion.speed) * v.hold,
    });
  for (const [k, c] of Object.entries(v)) visit(c, path + '.' + k, file);
}
for (const f of files) {
  let m;
  try {
    m = await import(pathToFileURL(f).href);
  } catch (e) {
    continue;
  }
  for (const [k, v] of Object.entries(m)) visit(v, k, f);
}
found.sort((a, b) => b.product - a.product);
console.log(found.length, 'frames with motion; top 8:');
for (const x of found.slice(0, 8)) console.log(JSON.stringify(x));
console.log(
  'max speed',
  Math.max(...found.map((x) => Math.abs(x.speed))),
  'max hold among moving',
  Math.max(...found.map((x) => x.hold)),
);

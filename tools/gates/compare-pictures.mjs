// Records, or checks, a digest of every picture the game presents on every tape in both profiles:
// the way to show that a change leaves what the page displays exactly as it was.
// Usage: node tools/gates/compare-pictures.mjs record|check <directory> [tape...]
// "record" runs the build it sits in (dist/) and writes <directory>/<tape>-<profile>.json; "check"
// replays and lists the presents whose digest differs from the recorded one (by stage frame).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { replay } from '../../tests/replays/controller.mjs';
import { scenarios } from '../../tests/replays/scenarios.mjs';
import { PROFILES } from '../../tests/graphics.mjs';

const [command, directory, ...wanted] = process.argv.slice(2);
const random = JSON.parse(
  readFileSync(new URL('../../tests/replays/random.json', import.meta.url)),
);

if ((command !== 'record' && command !== 'check') || directory === undefined) {
  console.error('Usage: node tools/gates/compare-pictures.mjs record|check <directory> [tape...]');
  process.exit(2);
}

let total = 0;
let mismatched = 0;

mkdirSync(directory, { recursive: true });

for (const scenario of scenarios) {
  if (wanted.length > 0 && !wanted.includes(scenario.id)) {
    continue;
  }

  for (const graphics of PROFILES) {
    const tape = random[scenario.id];
    const file = `${directory}/${scenario.id}-${graphics}.json`;
    const digests = [];
    let draws = 0;

    await replay(
      scenario,
      () => tape[draws++][2],
      () => {},
      undefined,
      (picture, frame) => {
        digests.push([
          frame,
          `${picture.width} x ${picture.height}`,
          createHash('sha1').update(picture.pixels).digest('hex').slice(0, 12),
        ]);
      },
    );

    total += digests.length;

    if (command === 'record') {
      writeFileSync(file, JSON.stringify(digests));
      continue;
    }

    if (!existsSync(file)) {
      console.log(scenario.id, graphics, 'NO RECORDING');
      continue;
    }

    const recorded = JSON.parse(readFileSync(file, 'utf8'));
    const bad = [];

    if (recorded.length !== digests.length) {
      console.log(
        scenario.id,
        graphics,
        'PRESENT COUNT',
        recorded.length,
        'recorded',
        digests.length,
        'now',
      );
    }

    digests.forEach((entry, index) => {
      const old = recorded[index];

      if (!old || old[2] !== entry[2] || old[1] !== entry[1]) {
        bad.push(entry[0] + (old && old[1] !== entry[1] ? '(size)' : ''));
      }
    });
    mismatched += bad.length;
    console.log(
      scenario.id,
      graphics,
      'presents',
      digests.length,
      'differing',
      bad.length,
      bad.slice(0, 12).join(','),
    );
  }
}

console.log('presents', total, 'differing', mismatched);

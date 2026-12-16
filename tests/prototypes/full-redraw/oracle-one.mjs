// Records, or checks, a digest of every picture the game presents on every tape in both profiles.
// Usage: node tests/prototypes/full-redraw/oracle.mjs record|check <directory> [tape...]
// "record" runs the code it sits in and writes <directory>/<tape>-<profile>.json; "check" replays and
// lists the presents whose digest differs from the recorded one (grouped by stage frame).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { replay } from '../../replays/controller.mjs';
import { scenarios } from '../../replays/scenarios.mjs';

const [command, directory, ...wanted] = process.argv.slice(2);
const random = JSON.parse(readFileSync(new URL('../../replays/random.json', import.meta.url)));
let total = 0;
let mismatched = 0;

mkdirSync(directory, { recursive: true });

for (const scenario of scenarios) {
  if (wanted.length > 0 && !wanted.includes(scenario.id)) {
    continue;
  }

  for (const graphics of ['ega']) {
    const tape = random[scenario.id];
    const file = `${directory}/${scenario.id}-${graphics}.json`;
    const digests = [];
    let draws = 0;

    await replay(
      scenario,
      graphics,
      () => tape[draws++][2],
      () => {},
      undefined,
      (video, mode, frame) => {
        digests.push([
          frame,
          String(mode),
          createHash('sha1').update(video).digest('hex').slice(0, 12),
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

      if (!old || old[2] !== entry[2] || old[1].replace('ega', 'picture') !== entry[1]) {
        bad.push(
          `${index}@${entry[0]}${old && old[1].replace('ega', 'picture') !== entry[1] ? '(mode)' : ''}`,
        );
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
      bad.slice(0, Number(process.env.SHOW ?? 12)).join(','),
    );
  }
}

console.log('presents', total, 'differing', mismatched);

// Records, on the prepared archive of the tagged original, the sound of every tape frame by frame (the
// cue selected, the cue the sequencer has started, the passes of the main loop: tests/replays/sound-frames.mjs)
// for the 23 tagged tapes and the candidate's own, in both profiles, and compares it with
// tests/fixtures/sound-frames.json. It takes as long as the observations (minutes); npm run verify:reference
// does it with the captures it makes anyway.
//   node tools/reference/record-sound-frames.mjs <archive>           compare with the fixture (exit 1 when it differs)
//   node tools/reference/record-sound-frames.mjs <archive> --write   write the fixture when there is none yet
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { captureObservations } from './observations/capture.mjs';

const FIXTURE = new URL('../../tests/fixtures/sound-frames.json', import.meta.url);
const [archiveArgument, option] = process.argv.slice(2);

assert.ok(
  archiveArgument,
  'usage: node tools/reference/record-sound-frames.mjs <archive> [--write]',
);
const { sound } = await captureObservations(resolve(archiveArgument));

if (option === '--write') {
  assert.ok(
    !existsSync(FIXTURE),
    'tests/fixtures/sound-frames.json exists; it is never overwritten',
  );
  writeFileSync(FIXTURE, `${JSON.stringify(sound, null, 2)}\n`);
} else {
  assert.deepEqual(sound, JSON.parse(readFileSync(FIXTURE, 'utf8')));
  console.log(`${Object.keys(sound).length} sound recordings equal the fixture`);
}

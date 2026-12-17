// Writes tests/replays/baseline.json: for every tape, the game's own state every 32 frames, with the clock
// and the speaker requests, and the sound frame by frame, as the game plays it now. The baseline first came
// from a run that matched the DOS recordings on every tape (commit f1d06093). It is written again only for an
// approved change of play, in a commit of its own whose diff shows what moved; without --replace it refuses
// to write over the file.
//   node tools/baseline/write-baseline.mjs [--replace]
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { replay } from '../../tests/replays/controller.mjs';
import { scenarios } from '../../tests/replays/scenarios.mjs';

const karate = JSON.parse(
  readFileSync(new URL('../../tests/fixtures/karate-followup.json', import.meta.url), 'utf8'),
);
import { soundWatcher } from '../../tests/replays/sound-frames.mjs';

const BASELINE = new URL('../../tests/replays/baseline.json', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const random = read('../../tests/replays/random.json');

assert.ok(
  !existsSync(BASELINE) || process.argv.includes('--replace'),
  'tests/replays/baseline.json exists; pass --replace to write it again',
);

const tapes = {};

for (const scenario of [...scenarios, karate]) {
  const tape = random[scenario.id];
  const intervals = [];
  const sound = soundWatcher();
  let draws = 0;

  await replay(
    scenario,
    (frame, limit) => {
      const next = tape[draws++];

      assert.deepEqual([frame, limit], next.slice(0, 2), `${scenario.id}: random request ${draws}`);

      return next[2];
    },
    (actual) => {
      intervals.push({
        frame: actual.frame,
        tick: actual.tick,
        state: actual.ownState,
        audio: actual.audio,
      });
    },
    (frame, game) => sound.inspectFrame(frame, game),
    undefined,
    sound.onBoundary,
    { pictures: false },
  );
  assert.equal(draws, tape.length, `${scenario.id}: every random draw`);
  tapes[scenario.id] = { intervals, sound: sound.encoded() };
  console.log(scenario.id, intervals.length);
}

writeFileSync(BASELINE, `${JSON.stringify({ version: 1, tapes }, null, 2)}\n`);
console.log(`${Object.keys(tapes).length} tapes written`);

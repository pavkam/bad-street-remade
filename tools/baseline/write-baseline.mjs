// Writes tests/replays/baseline.json: for every tape, the game's own state every 32 frames, with the clock
// and the speaker requests, and the sound frame by frame. Each tape is first held to the recordings it is
// checked against now; the file is written only when every one matches, and never over an existing one
// unless --replace is given (a baseline changes only for an approved change of play, in a commit of its own).
//   node tools/baseline/write-baseline.mjs [--replace]
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { replay } from '../../tests/replays/controller.mjs';
import { scenarios } from '../../tests/replays/scenarios.mjs';
import { soundWatcher } from '../../tests/replays/sound-frames.mjs';

const BASELINE = new URL('../../tests/replays/baseline.json', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { records } = read('../../tests/replays/observations.json');
const random = read('../../tests/replays/random.json');
const sounds = read('../../tests/fixtures/sound-frames.json');

assert.ok(
  !existsSync(BASELINE) || process.argv.includes('--replace'),
  'tests/replays/baseline.json exists; pass --replace to write it again',
);

const tapes = {};

for (const scenario of scenarios) {
  const old = records[`${scenario.id}/ega`];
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
      const before = old.intervals[intervals.length];

      for (const field of ['frame', 'tick', 'state', 'audio']) {
        assert.equal(actual[field], before[field], `${scenario.id}: ${field} at ${actual.frame}`);
      }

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
  assert.equal(intervals.length, old.intervals.length, `${scenario.id}: every interval`);
  assert.equal(sound.encoded(), sounds[`${scenario.id}/ega`], `${scenario.id}: sound`);
  tapes[scenario.id] = { intervals, sound: sound.encoded() };
  console.log(scenario.id, intervals.length);
}

writeFileSync(BASELINE, `${JSON.stringify({ version: 1, tapes }, null, 2)}\n`);
console.log(`${Object.keys(tapes).length} tapes written`);

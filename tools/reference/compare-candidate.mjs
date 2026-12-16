import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  assertExceptionsUsed,
  assertPictures,
} from '../../tests/replays/composition-exceptions.mjs';
import { openingClearTapes } from '../../tests/replays/opening-clears.mjs';
import { soundWatcher } from '../../tests/replays/sound-frames.mjs';
import { exportReplayContract, validateReplayContract } from './replay-contract.mjs';

export async function compareCandidate(serializedContract) {
  const contract = JSON.parse(serializedContract);
  // The original's sound frame by frame, which the same replays must show (sound-frames.mjs).
  const sound = JSON.parse(
    readFileSync(new URL('../../tests/fixtures/sound-frames.json', import.meta.url), 'utf8'),
  );
  validateReplayContract(contract);
  // Load the controller and its embedded artwork from the separately built candidate.
  const { replayInput } = await import('../../tests/replays/controller.mjs');
  let recordings = 0;

  for (const { input, observations } of contract.tapes) {
    for (const [profile, { random, intervals }] of Object.entries(observations)) {
      const label = `${input.id}/${profile}`;
      let drawIndex = 0;
      let intervalIndex = 0;
      let firstFrame = 1;
      const used = new Set();
      const watcher = soundWatcher();

      await replayInput(
        input,
        profile,
        (frame, bound, where) => {
          const draw = random[drawIndex++];
          const location = `${label}, ${where}: random request ${drawIndex}`;

          assert.ok(draw, `${location}, unexpected bound ${bound}`);
          assert.deepEqual([frame, bound], draw.slice(0, 2), `${location} frame and bound`);

          return draw[2];
        },
        (actual, where) => {
          const interval = intervals[intervalIndex++];
          const location = `${label}, ${where}, interval ${intervalIndex}`;

          assert.ok(interval, `${location}: unexpected interval`);
          assert.equal(actual.frame, interval.frame, `${location}: interval end`);
          assert.equal(actual.state, interval.state, `${location}: session and actor state`);
          const exception = assertPictures(
            assert,
            input.id,
            firstFrame,
            actual,
            interval,
            location,
          );

          if (exception) {
            used.add(exception);
            console.log(
              `${label}: listed exception ${exception.rule}, frames ${exception.frames.join(', ')}: picture digests of the interval left out`,
            );
          }

          firstFrame = actual.frame + 1;
          assert.equal(actual.tick, interval.tick, `${location}: clock tick`);
          assert.equal(actual.audio, interval.audio, `${location}: timed speaker requests`);
        },
        watcher.inspectFrame,
        undefined,
        watcher.onBoundary,
      );
      assert.equal(watcher.encoded(), sound[label], `${label}: the sound frame by frame`);
      assertExceptionsUsed(assert, input.id, used, label);
      assert.equal(drawIndex, random.length, `${label}: consumed random requests`);
      assert.equal(intervalIndex, intervals.length, `${label}: consumed intervals`);
      recordings++;
    }
  }

  return recordings;
}

export async function verifyCandidate(referenceRoot, captures, evidenceRevision) {
  const contract = await exportReplayContract(
    referenceRoot,
    captures,
    evidenceRevision,
    openingClearTapes,
  );
  const recordings = await compareCandidate(contract);

  console.log(`Candidate matched all ${recordings} CGA/EGA recordings.`);
}

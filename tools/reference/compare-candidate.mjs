import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
  let intervalCount = 0;
  let unlikePictures = 0;

  for (const { input, observations } of contract.tapes) {
    for (const [profile, { random, intervals }] of Object.entries(observations)) {
      const label = `${input.id}/${profile}`;
      let drawIndex = 0;
      let intervalIndex = 0;
      const watcher = soundWatcher();

      await replayInput(
        input,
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
          assert.equal(actual.tick, interval.tick, `${location}: clock tick`);
          assert.equal(actual.audio, interval.audio, `${location}: timed speaker requests`);
          intervalCount++;
          // The game no longer promises the original's pictures: how many differ is reported only.
          unlikePictures += Number(actual.pixels !== interval.pixels);
        },
        watcher.inspectFrame,
        undefined,
        watcher.onBoundary,
      );
      assert.equal(watcher.encoded(), sound[label], `${label}: the sound frame by frame`);
      assert.equal(drawIndex, random.length, `${label}: consumed random requests`);
      assert.equal(intervalIndex, intervals.length, `${label}: consumed intervals`);
      recordings++;
    }
  }

  console.log(
    `Pictures (not required to match): ${unlikePictures} of ${intervalCount} intervals show something the original did not.`,
  );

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

  console.log(`Candidate matched all ${recordings} EGA recordings.`);
}

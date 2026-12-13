import assert from 'node:assert/strict';
import { exportReplayContract, validateReplayContract } from './replay-contract.mjs';

export async function compareCandidate(serializedContract) {
  const contract = JSON.parse(serializedContract);

  validateReplayContract(contract);
  // Load the controller and its embedded artwork from the separately built candidate.
  const { replayInput } = await import('../../tests/replays/controller.mjs');
  let recordings = 0;

  for (const { input, observations } of contract.tapes) {
    for (const [profile, { random, intervals }] of Object.entries(observations)) {
      const label = `${input.id}/${profile}`;
      let drawIndex = 0;
      let intervalIndex = 0;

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
          assert.equal(actual.pixels, interval.pixels, `${location}: gameplay pixels`);

          if (interval.timing) {
            assert.equal(actual.tick, interval.timing.tick, `${location}: clock tick`);
            assert.equal(
              actual.audio,
              interval.timing.audio,
              `${location}: timed speaker requests`,
            );
            assert.equal(
              actual.presentations,
              interval.timing.presentations,
              `${location}: timed video presentations`,
            );
          }
        },
      );
      assert.equal(drawIndex, random.length, `${label}: consumed random requests`);
      assert.equal(intervalIndex, intervals.length, `${label}: consumed intervals`);
      recordings++;
    }
  }

  return recordings;
}

export async function verifyCandidate(referenceRoot, captures, evidenceRevision) {
  const contract = await exportReplayContract(referenceRoot, captures, evidenceRevision);
  const recordings = await compareCandidate(contract);

  console.log(`Candidate matched all ${recordings} tagged CGA/EGA recordings.`);
}

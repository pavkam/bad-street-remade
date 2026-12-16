import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { RECORDED_CUES, selectorOfCue } from './adapters/recorded/cue-numbers.mjs';
import compiled from '../dist/game/audio/compiled-score.js';

// The whole compiled score (cues, phrases, instruments, frequency unit) as the build produced it
// before the patches were written in whole frequency units. A change to a score or a patch that
// is not meant to change the sound must leave this digest alone.
const COMPILED_SCORE_DIGEST = '40b0255350c511231e55fe4287177557314f4c6428879ffd7bf48147b9d28944';

// The digest was taken with the cues in the order of their recorded selectors; the build lists them by
// name now, so they are put back in the recorded order before hashing. (The cues once also carried
// their selector; the game no longer needs it.) A cue now also says where the game enters it
// (`enterAfterSteps`, which the digest never held); it is left out of what is hashed.
const inRecordedOrder = {
  // The frequency unit is hashed under the name it had.
  frequencyStepHz: compiled.frequencyUnitHz,
  cues: Object.fromEntries(
    Object.entries(compiled.cues)
      // A cue added since is not in the recorded score: the digest says the recorded ones are unchanged.
      .filter(([name]) => RECORDED_CUES.includes(name))
      .sort(([a], [b]) => selectorOfCue(a) - selectorOfCue(b))
      .map(([name, cue]) => [
        name,
        Object.fromEntries(Object.entries(cue).filter(([field]) => field !== 'enterAfterSteps')),
      ]),
  ),
  instruments: compiled.instruments,
};

test('the compiled score is unchanged', () => {
  assert.equal(
    createHash('sha256').update(JSON.stringify(inRecordedOrder)).digest('hex'),
    COMPILED_SCORE_DIGEST,
  );
});

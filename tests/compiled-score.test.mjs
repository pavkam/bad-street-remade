import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import compiled from '../dist/game/audio/compiled-score.js';

// The whole compiled score (cues, phrases, instruments, frequency unit) as the build produced it
// before the patches were written in whole frequency units. A change to a score or a patch that
// is not meant to change the sound must leave this digest alone.
const COMPILED_SCORE_DIGEST = '40b0255350c511231e55fe4287177557314f4c6428879ffd7bf48147b9d28944';

test('the compiled score is unchanged', () => {
  assert.equal(
    createHash('sha256').update(JSON.stringify(compiled)).digest('hex'),
    COMPILED_SCORE_DIGEST,
  );
});

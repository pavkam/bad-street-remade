import assert from 'node:assert/strict';
import test from 'node:test';
import { AUDIBLE_FLOOR_HZ, REFRESH_BAND_HZ } from '../dist/game/audio/pc-speaker-model.js';

// The floor and the sweep period were measured numbers; they are exact multiples of the band.
test('the speaker model keeps the measured numbers to the bit', () => {
  assert.equal(REFRESH_BAND_HZ, 15.650051197720618);
  assert.equal(AUDIBLE_FLOOR_HZ, 46.95015359316186);
  assert.equal(256 * REFRESH_BAND_HZ, 4006.413106616478);
});

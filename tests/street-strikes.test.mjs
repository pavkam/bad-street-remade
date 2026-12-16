import assert from 'node:assert/strict';
import test from 'node:test';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { streetById } from '../dist/game/streets/street.js';

// The player's attacks by street, as the player once held them in a table by street number: streets
// 1 to 5 bring one family each and let the player sweep; streets 6 to 10 repeat the families without it.
const FAMILIES = ['combination', 'repeated', 'rising', 'heldLinked', 'jumpKick'];

test('each original street names the strikes the player had on it', () => {
  const streets = [...ORIGINAL_STREETS].sort((a, b) => a.id - b.id);

  assert.deepEqual(
    streets.map((street) => street.id),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );
  assert.equal(streetById(ORIGINAL_STREETS, 0).strikes, undefined, 'the startup street has none');

  for (const street of streets) {
    assert.deepEqual(street.strikes, {
      family: FAMILIES[(street.id - 1) % 5],
      sweep: street.id <= 5,
    });
  }
});

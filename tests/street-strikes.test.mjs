import assert from 'node:assert/strict';
import test from 'node:test';
import * as actions from '../dist/units/player/actions/index.js';
import { ORIGINAL_TEN } from './adapters/original-streets.mjs';

// The player's attacks by street, as the player once held them in a table by street number: streets
// 1 to 5 bring one pair each and let the player sweep; streets 6 to 10 repeat the pairs without it.
const PAIRS = [
  { up: actions.CombinationStrike, forward: actions.ForwardStrike },
  { up: actions.RepeatedStrike, forward: actions.LiftStrike },
  { up: actions.RisingStrike, forward: actions.TurningStrike },
  { up: actions.HeldLinkedStrike, forward: actions.ExtendedStrike },
  // The kick also answers attack with up and forward, which no other pair does.
  { up: actions.JumpKick, forward: actions.RaisedStrike, upForward: actions.JumpKick },
];

test('each original street names the attacks the player had on it', () => {
  const streets = [...ORIGINAL_TEN].sort((a, b) => a.id - b.id);

  assert.deepEqual(
    streets.map((street) => street.id),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );

  for (const street of streets) {
    assert.deepEqual(street.attacks, {
      ...PAIRS[(street.id - 1) % 5],
      ...(street.id <= 5 ? { back: actions.Sweep } : {}),
    });
  }
});

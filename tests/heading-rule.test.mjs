import assert from 'node:assert/strict';
import test from 'node:test';
import { headingOpposesFacing } from '../dist/game/actors/player/reactions.js';
import { ActorDirection } from '../dist/game/playfield/motion-rules.js';

// Original 0000:5706: a negative heading byte (255, left) opposes facing right; a non-negative
// heading is compared with the facing byte itself (right 0, left 1), so heading right opposes
// facing left. The heading byte is 0 or 255, never 1.
test('the heading opposes the facing exactly when they point opposite ways', () => {
  const RIGHT = 0;
  const LEFT = 1;

  assert.equal(headingOpposesFacing(ActorDirection.Right, RIGHT), false);
  assert.equal(headingOpposesFacing(ActorDirection.Right, LEFT), true);
  assert.equal(headingOpposesFacing(ActorDirection.Left, RIGHT), true);
  assert.equal(headingOpposesFacing(ActorDirection.Left, LEFT), false);
});

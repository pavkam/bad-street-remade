import assert from 'node:assert/strict';
import test from 'node:test';
import { Actor } from '../dist/game/actors/actor.js';
import { ActorDirection } from '../dist/game/entities/motion-rules.js';
import { isLeftOf } from '../dist/game/entities/playfield.js';

// The original has two rules for which of two actors is on the left: the facing counts from the split
// of the off-screen stretch (routine 4a3f to 4a64, isLeftOf) and the side of a blow is a plain
// comparison (502f). They differ when one actor stands in that stretch and the other does not, so they
// are not one rule to unify.
const STRETCH = 450;
const STREET = 5;

function headingFrom(actorX, playerX) {
  const player = { seen: { projectedX: playerX }, blow: {} };
  const actor = { state: { seen: { projectedX: actorX } }, game: { entities: { player } } };

  Actor.prototype.setPlayerAttackerHeading.call(actor);

  return player.blow.direction;
}

test('the side of a blow is plain and the facing counts from the split: they differ in the stretch', () => {
  assert.equal(
    isLeftOf(STRETCH, STREET),
    true,
    'the facing takes the actor in the stretch as left',
  );
  assert.equal(headingFrom(STRETCH, STREET), ActorDirection.Left, 'the blow comes from the right');
});

test('they agree when both are on the street', () => {
  assert.equal(isLeftOf(STREET, 100), true);
  assert.equal(headingFrom(STREET, 100), ActorDirection.Right);
});

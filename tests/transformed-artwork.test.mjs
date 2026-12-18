import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { transformedHitReaction } from '../dist/units/enemies/reactions/transform.js';
import { HoldState } from '../dist/combat/hold.js';

// A struck enemy takes the narrow artwork, then the wide fight cloud one, and goes back to the artwork it
// had before the transformation: when the hit ends, and when the actor leaves the street while
// transformed. Both go the way the game goes: the transformation installs the reaction that ends the
// hold, and the test lets the attacker's state end it (the attacker moves on, or lets go and the actor
// reaches the exit band). An artwork is its size and the place it stands in.
const ARTWORKS_AFTER_EACH_UPDATE = [
  ...Array(3).fill('ordinary 0'),
  'tall 0',
  ...Array(10).fill('wide'),
];

/** A standing as its size and, when it has one, its place. */
const artworkOf = ({ size, place }) => (place === undefined ? size : `${size} ${String(place)}`);

function mafioso() {
  const { game } = actorFixture('mafioso-from-right');
  const actor = game.units.create(1);

  const attacker = game.slots.player;

  return { actor, attacker, artwork: () => artworkOf(actor.state.standing) };
}

/** The attacker's state ends the hold: the reaction the transformation installed answers with its behavior. */
function endHold(actor, attacker, state) {
  attacker.holdState = state;
  const fired = actor.reactions.fire('always');

  assert.ok(fired, 'the transformation installed a reaction that ends the hold');

  return fired.respond.create();
}

/** Runs a reaction for `updates` steps and lists the artwork the actor holds after each. */
function run(reaction, updates, artwork) {
  return Array.from({ length: updates }, () => {
    reaction.next();

    return artwork();
  });
}

test('a transformation narrows, goes into the fight cloud, and is restored to the artwork before it', () => {
  const { actor, attacker, artwork } = mafioso();
  const began = artwork();

  assert.deepEqual(run(transformedHitReaction(actor), 14, artwork), ARTWORKS_AFTER_EACH_UPDATE);
  endHold(actor, attacker, HoldState.Idle).next();
  assert.equal(artwork(), began);
});

test('leaving while transformed restores the same artwork', () => {
  const { actor, attacker, artwork } = mafioso();
  const began = artwork();

  run(transformedHitReaction(actor), 6, artwork);
  assert.notEqual(artwork(), began, 'it is transformed');
  // A released attacker leaves the actor spinning in the fight cloud until it reaches the exit band.
  endHold(actor, attacker, HoldState.Released).next();
  assert.notEqual(artwork(), began, 'it still spins transformed');
  actor.state.seen.projectedX = 400;
  const leaving = actor.reactions.fire('always');

  assert.ok(leaving, 'the spin installed the reaction that sees the exit band');
  leaving.respond.create().next();
  assert.equal(artwork(), began);
});

test('a second transformation during the first restores the artwork the first left it with', () => {
  const { actor, attacker, artwork } = mafioso();

  run(transformedHitReaction(actor), 14, artwork);
  const second = run(transformedHitReaction(actor), 14, artwork);

  assert.deepEqual(
    second.slice(0, 5),
    ['wide', 'wide', 'wide', 'tall 0', 'wide'],
    'the second narrows and goes into the fight cloud again',
  );
  endHold(actor, attacker, HoldState.Idle).next();
  assert.equal(
    artwork(),
    'wide',
    'the fight cloud artwork the first one left it with, not the original',
  );
});

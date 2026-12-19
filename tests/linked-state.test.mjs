import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canRecoverFromLinkedAttack,
  hasLinkedAttackerMovedOn,
  isLinkedAttackerIdle,
  isLinkedAttackOver,
} from '../dist/units/hold.js';
import { game as createGame } from '../dist/game/game.js';
import { bringIn } from './adapters/street-units.mjs';

// What a linked entity's state says to the actor that owns it, expressed as the byte compares: "< 254" for recovery-ready, "<= 0 or 1" for recovery-idle and the sign bit for an
// attack in progress. The writers store only these four states (released, idle, active, selected).
const STATES = ['released', 'idle', 'active', 'selected'];

function ownerOf(state) {
  const game = createGame();

  bringIn(game, 'player');
  // A fighter: the one kind of unit that is held. It is partnered with the player from the moment it comes in.
  const owner = bringIn(game, 'mafioso-from-right');

  game.playfield.units.player.holdState = state;

  return owner;
}

test('recovery is ready in every state but the one that has chosen its target', () => {
  assert.deepEqual(
    STATES.map((state) => canRecoverFromLinkedAttack(state)),
    [true, true, true, false],
  );
});

test('recovery is idle only once the attacker has let go or nothing is in progress', () => {
  assert.deepEqual(
    STATES.map((state) => isLinkedAttackOver(state)),
    [true, true, false, false],
  );
});

test('the attacker has moved on once it is idle or acting, not when it let go or chose its target', () => {
  assert.deepEqual(
    STATES.map((state) => hasLinkedAttackerMovedOn(state)),
    [false, true, true, false],
  );
});

test('an attack is in progress from the moment it begins until it lets go', () => {
  assert.deepEqual(
    STATES.map((state) => ownerOf(state).partnerActionActive()),
    [false, false, true, true],
  );
});

// A hold's reaction fires in the update that sees the attacker move on, so nothing is remembered between
// updates (the response is set only in states whose own answer accepts it).
test('every state that has moved on also ends the hold', () => {
  assert.ok(STATES.filter(hasLinkedAttackerMovedOn).every(canRecoverFromLinkedAttack));
  assert.ok(STATES.filter(isLinkedAttackerIdle).every(isLinkedAttackOver));
});

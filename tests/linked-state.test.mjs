import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';

// What a linked entity's state says to the actor that owns it, recorded from the byte compares the
// original used: "< 254" for recovery-ready, "<= 0 or 1" for recovery-idle and the sign bit for an
// attack in progress. The writers store only these four states (released, idle, active, selected).
const STATES = ['released', 'idle', 'active', 'selected'];
const RECORDED_BYTE = { released: 0, idle: 1, active: 254, selected: 255 };

function setLinkedState(entity, state) {
  entity.linkedState = RECORDED_BYTE[state];
}

function ownerOf(state) {
  const game = new GameComponents();
  const owner = game.actors.create(2);

  game.entities.items[2].linkedSlot = 3;
  setLinkedState(game.entities.items[3], state);

  return owner;
}

test('recovery is ready in every state but the one that has chosen its target', () => {
  assert.deepEqual(
    STATES.map((state) => ownerOf(state).linkedRecoveryReady()),
    [true, true, true, false],
  );
});

test('recovery is idle only once the attacker has let go or nothing is in progress', () => {
  assert.deepEqual(
    STATES.map((state) => ownerOf(state).linkedRecoveryIdle()),
    [true, true, false, false],
  );
});

test('an attack is in progress from the moment it begins until it lets go', () => {
  assert.deepEqual(
    STATES.map((state) => ownerOf(state).linkedActionActive()),
    [false, false, true, true],
  );
});

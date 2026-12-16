// What the effect actors read from one another (the original held each value once). Two actors that
// reappear after a wait can be alive together, and the second to start changes where the first comes
// back and which facing it takes as saved: those are rules, so they stay shared by kind. Two thrown
// pieces cannot be alive together, so a piece keeps its own vertical phase.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../dist/game/entities/motion-rules.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

function twoBubbles() {
  const { game } = actorFixture(SpawnPreset.SpeechBubble);

  assert.equal(
    game.entityAssets.initializeEntityFromDescriptor(
      game.entities.slot(2),
      SpawnPreset.SpeechBubble,
    ),
    'spawned',
  );

  return { first: game.actors.create(1), second: game.actors.create(2) };
}

test('two actors that reappear can be alive together, and the second sets where the first comes back', () => {
  const { first, second } = twoBubbles();

  first.state.x = 100;
  second.state.x = 200;
  first.beginRecovery();
  second.beginRecovery();
  first.advanceRecovery();
  assert.equal(first.state.x, 200);
});

test('an actor notices a turn against the facing the last actor saved', () => {
  const { first, second } = twoBubbles();

  first.state.facing = Facing.Left;
  second.state.facing = Facing.Right;
  first.snapshotFacing();
  second.snapshotFacing();
  assert.equal(first.saveWhenFacingChanges(), true);
});

test('no second thrown piece can be alive beside one: the room for a piece holds one', () => {
  for (const first of [SpawnPreset.Basketball, SpawnPreset.GorillaAttack]) {
    for (const second of [SpawnPreset.Basketball, SpawnPreset.GorillaAttack]) {
      const { game } = actorFixture(first);

      assert.equal(
        game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(2), second),
        'retry',
        `${first} then ${second}`,
      );
    }
  }
});

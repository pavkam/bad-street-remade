// What two actors of one kind would read from one another (the original held each value once). The
// motorcyclist rides in from where he last was and against the facing he last saved, and a thrown
// piece keeps its vertical phase; neither can be alive beside another of its kind, so no second
// actor changes what the first reads.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

test('no second motorcyclist can be alive beside one: he takes both places', () => {
  const { game } = actorFixture(SpawnPreset.Motorcyclist);

  assert.equal(
    game.playfield.spawner.spawn(game.slots.at(2), game.cast.spawns[SpawnPreset.Motorcyclist]),
    'retry',
  );
});

test('no second thrown piece can be alive beside one: the room for a piece holds one', () => {
  for (const first of [SpawnPreset.Basketball, SpawnPreset.GorillaAttack]) {
    for (const second of [SpawnPreset.Basketball, SpawnPreset.GorillaAttack]) {
      const { game } = actorFixture(first);

      assert.equal(
        game.playfield.spawner.spawn(game.slots.at(2), game.cast.spawns[second]),
        'retry',
        `${first} then ${second}`,
      );
    }
  }
});

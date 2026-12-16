// One chance for all grannies (the original has one field too): the latest to start her patrol sets
// it and every granny rolls against it, so a second granny's patrol changes what the first rolls.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

test('the first granny rolls against the chance the second granny set', () => {
  let draw = 0;
  const { game } = actorFixture(SpawnPreset.GrannyFromRight, () => draw);

  assert.equal(
    game.entityAssets.initializeEntityFromDescriptor(
      game.entities.slot(2),
      SpawnPreset.GrannyFromRight,
    ) === 'spawned',
    true,
  );
  const first = game.actors.create(1);
  const second = game.actors.create(2);

  // Step 0 of the bonus counter is no chance; step 4 is 70 in 100 (a draw of 60 or more).
  game.purse.current.progress = 0;
  first.setPurseChanceForAllGrannies();
  assert.equal(game.cast.sharedByKind.granny.throwChancePercent, 0);

  // The first granny is still rolling when the second starts her patrol at a higher step.
  game.purse.current.progress = 16;
  second.setPurseChanceForAllGrannies();
  assert.equal(game.cast.sharedByKind.granny.throwChancePercent, 70);

  // A draw of 130 throws for the first granny too. Had each granny her own chance, hers would be 0.
  draw = 130;
  assert.equal(first.chance(first.throwChancePercent), true);
  draw = 59;
  assert.equal(first.chance(first.throwChancePercent), false);
});

import { projectedFromPixels } from './adapters/recorded/projected.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { EntityKind } from '../dist/game/entities/kinds.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { ActorSignal } from '../dist/game/actors/action.js';

for (const preset of [SpawnPreset.InvisibleScalper, SpawnPreset.Scalper]) {
  for (const random of [20, 180]) {
    for (const blocked of ['none', 'asset', 'pool', 'timeout']) {
      test(`carrier ${preset}, random ${random}, blocked ${blocked}: bomb/life drops remain mutually exclusive`, () => {
        const { game: state, services } = actorFixture(preset);
        let maximumDrops = 0;

        state.randomInteger = (limit) => random % limit;
        state.entities.items[0].seen.projectedX = projectedFromPixels(100);
        state.entities.items[1].seen.projectedX = projectedFromPixels(80);

        if (blocked === 'asset') {
          assert.equal(
            state.entityAssets.initializeEntityFromDescriptor(
              state.entities.slot(2),
              SpawnPreset.GrannyPurse,
            ) === 'spawned',
            true,
          );
          state.entities.items[2].actionLockTicks = 2;
        } else if (blocked === 'pool') {
          for (const actor of state.entities.items.slice(2)) {
            actor.role = EntityKind.MafiosoBlade;
            actor.actionLockTicks = 2;
          }
        }

        for (let tick = 0; tick < 36; tick++) {
          if (blocked === 'timeout' && tick === 1) {
            state.entities.items[1].timeout.passed = true;
          }

          state.actionFrames.advanceEntityActionFrames(services);
          const drops = state.entities.items.filter(
            (actor) => actor.role === EntityKind.FlyingHeart || actor.role === EntityKind.Bomb,
          ).length;

          assert.ok(drops <= 1, 'Bomb and life never coexist');
          maximumDrops = Math.max(maximumDrops, drops);
        }

        assert.equal(maximumDrops, blocked === 'none' ? 1 : 0, 'The drop path actually executes');
      });
    }
  }
}

test('a jump signal interrupts the active Mafioso routine on the next update', () => {
  const { game, services } = actorFixture(SpawnPreset.MafiosoFromRight);
  const actor = game.actors.get(1);

  for (let tick = 0; tick < 5; tick++) {
    if (tick === 4) {
      actor.requestSignal(ActorSignal.Jump);
    }

    game.actors.prepareActions();
    game.actionFrames.advanceEntityActionFrames(services);
  }

  assert.equal(actor.control.lastSelection.identity.name, 'signal:Jump');
});

import { projectedFromPixels } from './adapters/recorded/projected.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { ActorKind } from '../dist/units/kinds.js';
import { SpawnPreset } from './adapters/recorded/kind-numbers.mjs';
import { ActorSignal } from '../dist/combat/signal.js';

for (const preset of [SpawnPreset.InvisibleScalper, SpawnPreset.Scalper]) {
  for (const random of [20, 180]) {
    for (const blocked of ['none', 'asset', 'pool', 'timeout']) {
      test(`carrier ${preset}, random ${random}, blocked ${blocked}: bomb/life drops remain mutually exclusive`, () => {
        const { game: state, services } = actorFixture(preset);
        let maximumDrops = 0;

        state.randomInteger = (limit) => random % limit;
        state.slots.items[0].seen.projectedX = projectedFromPixels(100);
        state.slots.items[1].seen.projectedX = projectedFromPixels(80);

        if (blocked === 'asset') {
          assert.equal(
            state.playfield.spawner.spawn(
              state.slots.at(2),
              state.cast.spawns[SpawnPreset.GrannyPurse],
            ) === 'spawned',
            true,
          );
          state.slots.items[2].actionLockTicks = 2;
        } else if (blocked === 'pool') {
          for (const actor of state.slots.items.slice(2)) {
            actor.role = ActorKind.MafiosoBlade;
            actor.actionLockTicks = 2;
          }
        }

        for (let tick = 0; tick < 36; tick++) {
          if (blocked === 'timeout' && tick === 1) {
            state.slots.items[1].timeout.passed = true;
          }

          state.playfield.advanceAnimations(services);
          const drops = state.slots.items.filter(
            (actor) => actor.role === ActorKind.FlyingHeart || actor.role === ActorKind.Bomb,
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
    game.playfield.advanceAnimations(services);
  }

  assert.equal(actor.control.lastSelection.identity.name, 'signal:Jump');
});

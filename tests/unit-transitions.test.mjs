import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { UnitSignal } from '../dist/units/signal.js';
import { GameParameters } from '../dist/parameters.js';
import { bringIn, standIn, statesOf } from './adapters/street-units.mjs';

for (const preset of ['invisible-scalper', 'scalper']) {
  for (const random of [20, 180]) {
    for (const blocked of ['none', 'asset', 'street', 'timeout']) {
      test(`carrier ${preset}, random ${random}, blocked ${blocked}: bomb/life drops remain mutually exclusive`, () => {
        const { game: state, services, player, unit: carrier } = actorFixture(preset);
        let maximumDrops = 0;

        state.randomInteger = (limit) => random % limit;
        player.state.seen.projectedX = 200;
        carrier.state.seen.projectedX = 160;

        if (blocked === 'asset') {
          // Another thrown thing holds the room a drop needs.
          bringIn(state, 'granny-purse').state.actionLockTicks = 2;
        } else if (blocked === 'street') {
          // The street is full: with the carrier, as many others as it holds, none of them in the room's way.
          for (let others = 1; others < GameParameters.street.mostOthers; others++) {
            standIn(state, undefined, UnitKind.Basketball).state.actionLockTicks = 2;
          }
        }

        for (let tick = 0; tick < 36; tick++) {
          if (blocked === 'timeout' && tick === 1) {
            carrier.state.timeout.passed = true;
          }

          state.playfield.units.advanceAnimations(services);
          const drops = statesOf(state).filter(
            ({ role }) => role === UnitKind.FlyingHeart || role === UnitKind.Bomb,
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
  const { game, services, unit: actor } = actorFixture('mafioso-from-right');

  for (let tick = 0; tick < 5; tick++) {
    if (tick === 4) {
      actor.requestSignal(UnitSignal.Jump);
    }

    game.playfield.units.prepareActions();
    game.playfield.units.advanceAnimations(services);
  }

  assert.equal(actor.control.lastSelection.identity.name, 'signal:Jump');
});

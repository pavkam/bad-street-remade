import assert from 'node:assert/strict';
import test from 'node:test';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { startCast } from './adapters/play-stage.mjs';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { UnitSignal } from '../dist/units/signal.js';
import { GameParameters } from '../dist/parameters.js';
import { bringIn, standIn, statesOf } from './adapters/street-units.mjs';

for (const preset of ['invisible-shorty', 'shorty']) {
  for (const random of [20, 180]) {
    for (const blocked of ['none', 'asset', 'street', 'timeout']) {
      test(`carrier ${preset}, random ${random}, blocked ${blocked}: bomb/life drops remain mutually exclusive`, () => {
        const { game: state, player, unit: carrier } = actorFixture(preset);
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

          state.playfield.units.advanceAnimations();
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

test('a jump signal interrupts the active Thug routine on the next update', () => {
  const { game, unit: actor } = actorFixture('thug-from-right');

  for (let tick = 0; tick < 5; tick++) {
    if (tick === 4) {
      actor.requestSignal(UnitSignal.Jump);
    }

    game.playfield.units.prepareActions();
    game.playfield.units.advanceAnimations();
  }

  assert.equal(actor.control.lastSelection.identity.name, 'signal:Jump');
});

test('a startled Thug finishes the interrupted stride and takes two more before returning to patrol', () => {
  const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 152 }] });
  const [, thug] = stage.game.playfield.units.present();
  const pose = () => thug.state.shownPose.image;
  const forward = 'thug/walk-long-stride';
  const together = 'thug/walk-feet-together';
  const raised = 'thug/walk-front-foot-raised';
  const stride = [forward, together, raised];

  thug.beginBehavior({ create: () => thug.fastAttack() });

  // Interrupt the second of the three retreat strides with the feet together.
  for (const image of [together, raised, together]) {
    assert.notEqual(
      stage.until(() => pose() === image, 60),
      null,
      image,
    );
  }

  thug.requestSignal(UnitSignal.Jump);
  stage.update();
  assert.equal(pose(), 'thug/flinch-knife-at-hip');
  const reaction = thug.control.lastSelection;
  const changes = [];

  for (let turn = 0; turn < 40 && thug.control.lastSelection === reaction; turn++) {
    if (pose() !== changes.at(-1)) {
      changes.push(pose());
    }

    stage.update();
  }

  assert.equal(thug.control.lastSelection, thug.control.defaultSelection);
  // The pending movement resumes at the raised foot. Starting the reaction
  // reset the shared repeat count, so this is followed by two full strides.
  assert.deepEqual(changes, ['thug/flinch-knife-at-hip', forward, raised, ...stride, ...stride]);
});

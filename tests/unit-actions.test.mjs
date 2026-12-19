import assert from 'node:assert/strict';
import test from 'node:test';
import { responses } from '../dist/units/action.js';
import { UnitSignal } from '../dist/units/signal.js';
import { Impact } from '../dist/units/impact.js';
import { ControlButton, holdButtons } from './adapters/buttons.mjs';
import { actorFixture } from './adapters/actor-native-fixture.mjs';
import { isRunning } from './adapters/engine-views.mjs';
import { bringIn, emptyStreet } from './adapters/street-units.mjs';

test('a unit owns isolated action state: the next of its kind starts with none, and a new stage stops it', () => {
  const { game, unit: actor, player } = actorFixture('mafioso-from-right');

  assert.notEqual(actor.control, player.control);
  assert.equal(Object.hasOwn(actor.state, 'control'), false);
  actor.requestSignal(UnitSignal.Jump);
  assert.equal(player.control.pending, null);
  game.playfield.units.leave(actor.state);
  const replacement = bringIn(game, 'mafioso-from-right');

  assert.notEqual(replacement, actor);
  assert.notEqual(replacement.control, actor.control);
  assert.equal(replacement.control.pending, null);
  emptyStreet(game);
  assert.equal(isRunning(actor), false);
  assert.equal(isRunning(replacement), false);
});

test('projectile follow-ups use the linked target recovery policy for physical input and impacts', () => {
  const { game, unit: actor, player } = actorFixture('karate-guy');

  actor.takePartner(player.state);

  for (let buttons = 0; buttons <= ControlButton.All; buttons++) {
    player.control.lastSelection = player.control.defaultSelection;
    holdButtons(game, buttons);
    player.control.lastSelection = player.readSelection();
    assert.equal(actor.partnerAllowsFollowup(), buttons !== ControlButton.Down, `input ${buttons}`);
  }

  for (const impact of Object.values(Impact)) {
    const response = player.answerToImpact(impact);

    if (response === undefined) {
      continue;
    }

    player.control.lastSelection = response;
    assert.equal(actor.partnerAllowsFollowup(), true, `impact ${impact}`);
  }
});

test('a unit can replace, ignore or inherit an individual response', () => {
  const inherited = [];
  const answer = responses(
    (name) => {
      inherited.push(name);

      return 'normal';
    },
    { shove: () => 'stumble', trip: () => undefined },
  );

  assert.equal(answer('shove'), 'stumble');
  assert.equal(answer('trip'), undefined);
  assert.equal(answer('blast'), 'normal');
  assert.equal(answer('constructor'), 'normal');
  assert.deepEqual(inherited, ['blast', 'constructor']);
  assert.throws(() => responses(null, {}), /inherited/);
  assert.throws(() => responses(answer, { trip: true }), /handlers.trip/);
});

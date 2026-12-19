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

test('a unit tests alternatives in priority order and consumes only the first matching decision', () => {
  const { unit } = actorFixture('mafioso-from-right');
  const log = [];
  let ready = false;
  const choice = (move, matches) => ({
    when() {
      log.push(move);

      return ready && matches;
    },
    *play() {
      log.push(`play ${move}`);
      yield 1;
    },
  });

  unit.react('always', choice('retreat', false), choice('dodge', true), choice('attack', true));
  unit.beforeFrame();
  assert.deepEqual(log, ['retreat', 'dodge', 'attack']);
  assert.ok(unit.reactions.has('always'));
  ready = true;
  unit.beforeFrame();
  unit.advance();
  assert.deepEqual(log, ['retreat', 'dodge', 'attack', 'retreat', 'dodge', 'play dodge']);
  assert.equal(unit.reactions.has('always'), false);
});

test('a replacement decision is atomic and cancelling it leaves the other phase active', () => {
  const { unit } = actorFixture('mafioso-from-right');
  const stay = { when: () => true, play: () => unit.vanish() };
  const flee = { when: () => true, play: () => unit.vanish() };

  unit.react('always', stay);
  unit.react('interruptible', stay);
  unit.react('interruptible', flee);
  assert.throws(() => unit.react('interruptible', stay, { when: () => true }), TypeError);
  assert.throws(() => unit.react('always', { ...stay, setAside: 1 }), TypeError);
  assert.throws(() => unit.react('sometimes', stay), RangeError);
  assert.throws(() => unit.react('always'), RangeError);
  assert.equal(unit.reactions.fire('interruptible'), flee);
  unit.react('interruptible', flee);
  unit.stopReaction('interruptible');
  assert.equal(unit.reactions.fire('interruptible'), undefined);
  assert.equal(unit.reactions.fire('always'), stay);
});

test('an actor awards points and the game refreshes lives only for an earned life', (t) => {
  const { unit, game } = actorFixture('mafioso-from-right');
  const panel = t.mock.method(game.hud, 'showPlayer');

  game.session.active.lives = 4;
  unit.award(49_999);
  assert.equal(panel.mock.callCount(), 0);
  unit.award(1);
  assert.equal(game.session.active.score, 50_000);
  assert.equal(game.session.active.lives, 5);
  assert.deepEqual(
    panel.mock.calls.map((call) => call.arguments),
    [['first', { lives: 5 }]],
  );
});

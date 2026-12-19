import assert from 'node:assert/strict';
import test from 'node:test';
import * as actions from '../dist/units/player.js';
import { unitKinds } from './adapters/shipped.mjs';
import { Facing } from '../dist/units/facing.js';
import { Interruption } from '../dist/units/state.js';
import { startCast } from './adapters/play-stage.mjs';
import { TEN_STREETS } from './adapters/ten-streets.mjs';

// The player's attacks by street, as the player once held them in a table by street number: streets
// 1 to 5 bring one pair each and let the player sweep; streets 6 to 10 repeat the pairs without it.
const PAIRS = [
  { up: actions.combinationStrike, forward: actions.forwardStrike },
  { up: actions.repeatedStrike, forward: actions.liftStrike },
  { up: actions.risingStrike, forward: actions.turningStrike },
  { up: actions.heldLinkedStrike, forward: actions.extendedStrike },
  // The kick also answers attack with up and forward, which no other pair does.
  { up: actions.jumpKick, forward: actions.raisedStrike, upForward: actions.jumpKick },
];

test('each shipped street names the attacks the player had on it', () => {
  assert.equal(TEN_STREETS.length, 10);

  for (const [index, street] of TEN_STREETS.entries()) {
    assert.deepEqual(street.attacks, {
      ...PAIRS[index % 5],
      ...(index < 5 ? { back: actions.sweep } : {}),
    });
  }
});

// A strike goes through the units in the order of play, the newest first, and lands on the first it can.
test('the player strikes the newest eligible unit and the opponent gauge follows it', () => {
  for (const protectedSecond of [false, true]) {
    const { game, states } = startCast({
      cast: [{ preset: 'mafioso-from-right' }, { preset: 'mafioso-from-right' }],
    });
    const [player, first, second] = states;

    Object.assign(player.seen, { projectedX: 100, facing: Facing.Right, groundRow: 160 });

    for (const enemy of [first, second]) {
      Object.assign(enemy.seen, { projectedX: 160, facing: Facing.Right, groundRow: 160 });
    }

    if (protectedSecond) {
      second.actionMode = Interruption.ByNothing;
    }

    const target = protectedSecond ? first : second;
    const other = protectedSecond ? second : first;

    assert.equal(
      game.playfield.units.unitOf(player).strike(unitKinds.player.hits.forwardStrike),
      true,
    );
    assert.equal(player.target, target);
    assert.equal(game.playfield.units.opponent, target);
    assert.equal(target.blow.by, unitKinds.player.hits.forwardStrike);
    assert.equal(other.blow.by, undefined);
  }
});

test('a unit can choose another enemy as its target without changing the opponent gauge', () => {
  const { game, states } = startCast({
    cast: [{ preset: 'mafioso-from-right' }, { preset: 'mafioso-from-right' }],
  });
  const [player, first, second] = states;
  const attacker = game.playfield.units.unitOf(first);
  const target = game.playfield.units.unitOf(second);
  const opponent = game.playfield.units.opponent;

  Object.assign(first.seen, { projectedX: 100, facing: Facing.Right, groundRow: 160 });
  Object.assign(second.seen, { projectedX: 160, facing: Facing.Right, groundRow: 160 });
  assert.equal(attacker.canStrike(target, unitKinds.player.hits.forwardStrike), false);

  attacker.canStrike = (other) => other === target;
  assert.equal(attacker.strike(unitKinds.player.hits.forwardStrike), true);
  assert.equal(first.target, second);
  assert.equal(second.partner, first);
  assert.equal(second.blow.by, unitKinds.player.hits.forwardStrike);
  assert.equal(player.blow.by, undefined);
  assert.equal(game.playfield.units.opponent, opponent);
});

test('the grabbed unit decides whether the holder shows a speech bubble at contact', () => {
  for (const preset of ['bulldog', 'mafioso-from-right']) {
    const {
      game,
      states: [player, victim],
    } = startCast({ cast: [{ preset }] });
    const holder = game.playfield.units.unitOf(player);

    Object.assign(player.seen, { projectedX: 100, facing: Facing.Right, groundRow: 160 });
    Object.assign(victim.seen, { projectedX: 146, facing: Facing.Right, groundRow: 160 });
    const grab = actions.forwardThrow(holder);

    grab.next();
    assert.equal(game.playfield.units.present().length, 2);
    grab.next();
    assert.equal(player.target, victim);
    const bubble = game.playfield.units
      .present()
      .find((actor) => actor.state.role === 'speech-bubble');

    if (preset === 'bulldog') {
      assert.ok(bubble);
      assert.equal(bubble.state.partner, player);
      assert.equal(bubble.state.facing, Facing.Right);
    } else {
      assert.equal(bubble, undefined);
    }

    grab.return();
  }
});

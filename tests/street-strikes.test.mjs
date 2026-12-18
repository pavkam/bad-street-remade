import assert from 'node:assert/strict';
import test from 'node:test';
import * as actions from '../dist/units/player/actions/index.js';
import { Facing } from '../dist/units/facing.js';
import { Interruption } from '../dist/units/state.js';
import { startCast } from './adapters/play-stage.mjs';
import { TEN_STREETS } from './adapters/ten-streets.mjs';

// The player's attacks by street, as the player once held them in a table by street number: streets
// 1 to 5 bring one pair each and let the player sweep; streets 6 to 10 repeat the pairs without it.
const PAIRS = [
  { up: actions.CombinationStrike, forward: actions.ForwardStrike },
  { up: actions.RepeatedStrike, forward: actions.LiftStrike },
  { up: actions.RisingStrike, forward: actions.TurningStrike },
  { up: actions.HeldLinkedStrike, forward: actions.ExtendedStrike },
  // The kick also answers attack with up and forward, which no other pair does.
  { up: actions.JumpKick, forward: actions.RaisedStrike, upForward: actions.JumpKick },
];

test('each shipped street names the attacks the player had on it', () => {
  const streets = [...TEN_STREETS].sort((a, b) => a.id - b.id);

  assert.deepEqual(
    streets.map((street) => street.id),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  );

  for (const street of streets) {
    assert.deepEqual(street.attacks, {
      ...PAIRS[(street.id - 1) % 5],
      ...(street.id <= 5 ? { back: actions.Sweep } : {}),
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

    assert.equal(game.units.unitOf(player).strike(actions.ForwardStrike.hit), true);
    assert.equal(player.target, target);
    assert.equal(game.units.opponent, target);
    assert.equal(target.blow.by, actions.ForwardStrike.hit);
    assert.equal(other.blow.by, undefined);
  }
});

test('a unit can choose another enemy as its target without changing the opponent gauge', () => {
  const { game, states } = startCast({
    cast: [{ preset: 'mafioso-from-right' }, { preset: 'mafioso-from-right' }],
  });
  const [player, first, second] = states;
  const attacker = game.units.unitOf(first);
  const target = game.units.unitOf(second);
  const opponent = game.units.opponent;

  Object.assign(first.seen, { projectedX: 100, facing: Facing.Right, groundRow: 160 });
  Object.assign(second.seen, { projectedX: 160, facing: Facing.Right, groundRow: 160 });
  assert.equal(attacker.canStrike(target), false);

  attacker.canStrike = (other) => other === target;
  assert.equal(attacker.strike(actions.ForwardStrike.hit), true);
  assert.equal(first.target, second);
  assert.equal(second.partner, first);
  assert.equal(second.blow.by, actions.ForwardStrike.hit);
  assert.equal(player.blow.by, undefined);
  assert.equal(game.units.opponent, opponent);
});

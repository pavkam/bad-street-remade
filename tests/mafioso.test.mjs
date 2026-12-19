import assert from 'node:assert/strict';
import test from 'node:test';
import { startCast } from './adapters/play-stage.mjs';
import { SpawnBehavior } from '../dist/units/action.js';
import { Impact } from '../dist/units/impact.js';
import { UnitKind } from './adapters/recorded/kinds.mjs';

function fight(move, side = 'right') {
  const stage = startCast({
    playerX: side === 'right' ? 100 : 204,
    cast: [{ preset: `mafioso-from-${side}`, x: 152 }],
  });
  const fighter = stage.game.playfield.units.present()[1];

  fighter.beginBehavior({ create: () => fighter[move]() });

  return { stage, fighter };
}

// Update and damage of each attempted cut. An earlier hit can put the player
// beyond the reach of a later stroke, so also check the stamina actually lost.
for (const [move, loss, cuts] of [
  ['upperThrust', 1, [[2, 1]]],
  ['lowerThrust', 2, [[2, 2]]],
  [
    'overheadSwing',
    1,
    [
      [4, 1],
      [6, 2],
    ],
  ],
  [
    'crossSlash',
    2,
    [
      [2, 1],
      [3, 2],
      [4, 2],
      [5, 1],
    ],
  ],
]) {
  for (const side of ['left', 'right']) {
    test(`mafioso ${move} from the ${side} strikes from his own sprite`, () => {
      const { stage, fighter } = fight(move, side);
      const initialHealth = stage.player.health;
      const attempts = [];
      const strike = fighter.strike;

      fighter.strike = (hit, origin) => {
        if (origin) {
          attempts.push([stage.updates, hit.damage]);
        }

        return strike(hit, origin);
      };

      for (let frame = 0; frame < 9; frame++) {
        stage.update();
        assert.equal(stage.states.length, 2);
      }

      assert.deepEqual(attempts, cuts);
      assert.equal(stage.player.health, initialHealth - loss);
      assert.equal(stage.player.partner, fighter.state);
      assert.equal(stage.player.blow.strikerAnchorX, side === 'right' ? 128 : 200);
      assert.equal(fighter.weapon, undefined);
    });
  }
}

test('a held knife and a thrown object exclude each other until the cut ends', () => {
  const { stage, fighter } = fight('upperThrust');
  const { playfield, cast } = stage.game;
  const ball = cast.spawns[UnitKind.Basketball];
  const throwBall = () =>
    fighter.launch({
      kind: ball.role,
      behavior: SpawnBehavior.Default,
      xOffset: 0,
      yOffset: 0,
      inheritFacing: true,
    });

  stage.update(2);
  assert.equal(playfield.spawn(ball), 'retry');
  assert.equal(throwBall(), false);
  stage.update(3);
  assert.equal(throwBall(), true);
  fighter.beginBehavior({ create: () => fighter.lowerThrust() });
  stage.update(2);
  assert.equal(fighter.weapon, undefined);
  assert.equal(stage.states.length, 3);
});

test('a hit interrupts the swing and frees the prop space', () => {
  const { stage, fighter } = fight('overheadSwing');

  stage.update(4);
  assert.ok(fighter.weapon);
  fighter.requestImpact(Impact.Stagger);
  stage.update(2);
  assert.equal(fighter.weapon, undefined);
  assert.equal(stage.game.playfield.units.canUseWeapon(), true);
});

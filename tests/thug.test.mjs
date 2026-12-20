import assert from 'node:assert/strict';
import test from 'node:test';
import { startCast } from './adapters/play-stage.mjs';
import { SpawnBehavior } from '../dist/units/action.js';
import { Impact } from '../dist/units/impact.js';
import { UnitKind } from './adapters/recorded/kinds.mjs';
import { NO_OUTPUT } from '../dist/audio/index.js';
import { spinningHit, thugMiddleStrike, thugOuterStrike } from '../dist/sounds/index.js';
import { STEP_MS } from '../dist/timing.js';

function fight(move, side = 'right') {
  const stage = startCast({
    playerX: side === 'right' ? 100 : 204,
    cast: [{ preset: `thug-from-${side}`, x: 152 }],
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
    test(`thug ${move} from the ${side} strikes from his own sprite`, () => {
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

test('the knife sweeps through repeated cuts and yields to contact, then the tune', () => {
  function listen(move, x, updates) {
    const heard = [];
    const stage = startCast({
      cast: [{ preset: 'thug-from-right', x }],
      speaker: {
        ...NO_OUTPUT,
        playTones(hz, voicing) {
          assert.ok(hz.some((pitch) => pitch > 0));

          if (heard.at(-1) !== voicing) {
            heard.push(voicing);
          }
        },
        silence() {
          heard.push(null);
        },
      },
    });
    const fighter = stage.game.playfield.units.present()[1];
    const { audio } = stage.game;
    const advance = audio.timer(0);

    audio.playMusic();
    advance(2000);
    heard.length = 0;
    fighter.beginBehavior({ create: () => fighter[move]() });

    for (let count = 1; count <= updates; count++) {
      stage.update();
      advance(2000 + count * STEP_MS);
    }

    return heard;
  }

  const thrust = thugMiddleStrike.voicing;
  const swing = thugOuterStrike.voicing;
  const theme = undefined;

  assert.deepEqual(listen('upperThrust', 152, 12), [thrust, spinningHit.voicing, theme]);
  assert.deepEqual(listen('crossSlash', 152, 12), [swing, spinningHit.voicing, theme]);
  // Just outside reach, each stroke is heard. The last two are back to back.
  assert.deepEqual(listen('repeatedAttack', 220, 25), [
    thrust,
    theme,
    swing,
    theme,
    thrust,
    swing,
    theme,
  ]);
});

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

import assert from 'node:assert/strict';
import test from 'node:test';
import { simulationSteps } from '../../dist/timing.js';
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { startCast } from '../adapters/play-stage.mjs';
import { bringIn } from '../adapters/street-units.mjs';

// Start each departure at the same distance. The Black Belt can still bump the
// player on his way out. Ordinary fighters spend three rests on the ground.
const departures = [
  ['thug-from-right', 4389, 'knockdown-face-down'],
  ['thug-from-left', 4389, 'knockdown-face-down'],
  ['granny-from-right', 2722, 'knockdown-face-down'],
  ['granny-from-left', 2722, 'knockdown-face-down'],
  ['bulldog', 4389, 'knockdown-on-back'],
  ['black-belt', 1833, 'knockdown-on-back'],
  ['gorilla', 4389, 'knockdown-curled'],
  ['dribbler', 2722, 'knockdown-on-back'],
  ['bruiser', 4389, 'knockdown-face-down'],
  ['businessman', 4389, 'knockdown-face-down'],
  ['old-man-from-right', 2722, 'knockdown-face-down'],
  ['old-man-from-left', 2722, 'knockdown-face-down'],
  ['cat', 4389, 'knockdown-on-back'],
  ['pimp', 4389, 'knockdown-face-down'],
  ['street-girl-from-right', 2722, 'knockdown-face-down'],
  ['street-girl-from-left', 2722, 'knockdown-face-down'],
  ['cat-lady-from-right', 2722, 'knockdown-face-down'],
  ['cat-lady-from-left', 2722, 'knockdown-face-down'],
  ['shorty', 1444],
  ['invisible-shorty', 1444],
  ['biker', 56],
];

function paired(preset) {
  const stage = startCast({
    cast: [{ preset, x: 208 }],
    playerX: 92,
    random: (limit) => limit - 1,
  });
  const actor = stage.game.playfield.units.present()[1];

  return { stage, actor };
}

for (const [preset, exitMs, grounded] of departures) {
  test(`${preset} leaves the street after a timeout and releases its space`, () => {
    const { stage, actor } = paired(preset);
    const { game } = stage;

    actor.state.timeout.passed = true;
    assert.equal(
      stage.until(() => actor.removed),
      simulationSteps(exitMs),
    );
    assert.equal(stage.player.health, preset === 'black-belt' ? 8 : 10);
    // The old man and the cat lady, left in peace, pay for it.
    assert.equal(game.session.active.score, /^(old-man|cat-lady)/.test(preset) ? 500 : 0);
    assert.equal(game.playfield.units.countEnemies(), 0);
    assert.equal(stage.present('bomb') || stage.present('flying-heart'), false);
    assert.equal(game.playfield.enter(game.cast.spawns[preset]), 'spawned');
  });

  if (grounded) {
    test(`${preset} lies still for three rests before removal`, () => {
      const { stage, actor } = paired(preset);

      actor.state.health = 0;

      for (let turn = 0; turn < simulationSteps(667); turn++) {
        stage.update();
        assert.equal(actor.removed, false);
        assert.equal(actor.state.shownPose.image, `${actor.state.role}/${grounded}`);
        assert.equal(actor.state.x, 208);
      }

      stage.update();
      assert.equal(actor.removed, true);
      assert.equal(stage.game.playfield.units.countEnemies(), 0);
    });
  }
}

// The blow that takes the last health sends him from the skid straight to the ground.
for (const preset of [
  'thug-from-right',
  'granny-from-right',
  'black-belt',
  'gorilla',
  'dribbler',
  'bruiser',
]) {
  for (const impact of [Impact.Light, Impact.Low, Impact.Upper, Impact.Airborne]) {
    test(`${preset} does not straighten up after a last blow (${impact})`, () => {
      const { stage, actor } = paired(preset);
      const [hero] = stage.game.playfield.units.present();
      const { stance } = actor.definition.poses.reactions;
      const shown = [];

      actor.state.health = 1;
      actor.receiveHit(hero, hit(impact, { height: 32, near: 0, far: 32, damage: 1 }));

      for (let turn = 0; turn < simulationSteps(4000) && !actor.removed; turn++) {
        stage.update();

        if (actor.state.health <= 0) {
          shown.push(actor.state.shownPose);
        }
      }

      assert.equal(actor.removed, true);
      assert.equal(shown.includes(stance), false);
    });
  }
}

for (const [preset, duration] of [
  ['basketball', 444],
  // 278 ms in the air, then 222 on the street and 222 to fall out of the picture.
  ['banana', 722],
  ['granny-purse', 500],
  ['invisible-projectile', 500],
  ['flying-heart', 5722],
]) {
  test(`an untouched ${preset} goes away without changing health or score`, () => {
    const { stage, actor } = paired(preset);

    stage.player.health = 6;
    assert.equal(
      stage.until(() => actor.removed),
      simulationSteps(duration),
    );
    assert.equal(stage.game.session.active.score, 0);
    assert.equal(stage.player.health, 6);
    assert.equal(stage.game.playfield.units.canUseWeapon(), true);
  });
}

test('two fighters leave independently and the stamina bar waits before following the survivor', () => {
  const { stage, actor } = paired('thug-from-right');
  const field = stage.game.playfield;
  const { units } = field;

  bringIn(stage.game, 'banana');
  assert.equal(field.stamina(false).opponent, actor);
  const survivor = bringIn(stage.game, 'granny-from-left');

  assert.equal(field.stamina(false).opponent, actor);
  units.leave(actor.state);
  assert.equal(field.stamina(false).opponent, undefined, 'clear the previous bar');

  for (let turn = 0; turn < simulationSteps(500); turn++) {
    assert.equal(field.stamina(false).opponent, undefined);
  }

  assert.equal(field.stamina(false).opponent, survivor);
  units.leave(survivor.state);
  units.opponentCountdown = 0;
  assert.equal(field.stamina(false).opponent, undefined);
  assert.equal(field.stamina(false).opponent, undefined, 'ignore the banana');
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../../dist/parameters.js';
import { hit } from '../../dist/units/hit.js';
import { Impact } from '../../dist/units/impact.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';

const KIND = 'old-man';
const FULL = GameParameters.player.maxHealth;
const swinging = (stage) => stage.first(KIND).shownPose?.image?.includes('cane-');

test('left alone, the old man strolls past slowly and never raises his cane', () => {
  const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 260 }] });
  const from = stage.first(KIND).x;
  let swung = false;

  // Five seconds.
  for (let turn = 0; turn < 90; turn++) {
    stage.update();
    swung ||= swinging(stage);
  }

  assert.equal(swung, false);
  assert.equal(stage.player.health, FULL);

  // Half a granny's pace: 27 units a second.
  const walked = from - stage.first(KIND).x;

  assert.ok(walked > 100 && walked < 160, `he walked ${walked} units`);
});

test('a hand laid on him makes him cross: three blows of the cane, then he walks on', () => {
  const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 150 }] });

  const [player, oldMan] = stage.game.playfield.units.present();

  oldMan.receiveHit(player, hit(Impact.Combination, { height: 32, near: 0, far: 40, damage: 0 }));
  let swings = 0;
  let wasSwinging = false;

  for (let turn = 0; turn < 500; turn++) {
    stage.update();
    const raised = stage.first(KIND).shownPose?.image?.endsWith('cane-raised');

    if (raised && !wasSwinging) {
      swings++;
    }

    wasSwinging = raised;
  }

  assert.equal(swings, 3);
  assert.equal(stage.player.health, FULL - 3, 'each blow costs a tooth');
  assert.equal(swinging(stage), false, 'he has made his point');
});

test('a fight near him makes him cross, and the cane lands on the thug too', () => {
  const stage = startCast({
    cast: [
      { preset: 'old-man-from-right', x: 260 },
      { preset: 'thug-from-right', x: 200 },
    ],
  });
  const thug = stage.first('thug');
  const before = thug.health;

  assert.notEqual(
    stage.until(() => swinging(stage)),
    null,
    'the thug cut the player, and the old man saw it',
  );
  assert.notEqual(
    stage.until(() => thug.health < before),
    null,
    'the cane reaches the thug',
  );
});

const always = (limit) => limit - 1;
const bubbleShown = (stage) =>
  stage.present('damn-kids-bubble') ? stage.first('damn-kids-bubble').shownPose?.image : undefined;

test('DAMN KIDS! comes before the cane: a player who stays close is warned, then hit once', () => {
  const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 150 }], random: always });
  const warned = stage.until(() => bubbleShown(stage) === 'old-man/bubble-damn-kids');

  assert.notEqual(warned, null, 'he shouts');
  assert.equal(stage.player.health, FULL, 'the words come first');

  const struck = stage.until(() => stage.player.health < FULL);

  assert.notEqual(struck, null, 'the cane comes down');
  assert.ok(struck >= 12, `the warning lasted ${struck} turns`);

  // He walks on: one blow, not the three of a cross spell.
  stage.update(40);
  assert.equal(stage.player.health, FULL - 1);
});

test('a player who steps away while the cane is up is not hit', () => {
  const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 150 }], random: always });

  assert.notEqual(
    stage.until(() => bubbleShown(stage) === 'old-man/bubble-damn-kids'),
    null,
  );
  stage.player.x -= 90;
  stage.update(60);
  assert.equal(stage.player.health, FULL);
});

test('he shouts at nobody who keeps his distance, and an outburst does not cost the 500', () => {
  const far = startCast({ cast: [{ preset: 'old-man-from-right', x: 300 }], random: always });

  far.update(40);
  assert.equal(far.present('damn-kids-bubble'), false);

  const near = startCast({ cast: [{ preset: 'old-man-from-right', x: 150 }], random: always });

  assert.notEqual(
    near.until(() => near.player.health < FULL),
    null,
  );
  near.timeout(KIND);
  assert.notEqual(
    near.until(() => !near.present(KIND)),
    null,
  );
  assert.equal(near.game.session.active.score, 500);
});

test('a cross spell opens with the words too', () => {
  const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 150 }] });
  const [player, oldMan] = stage.game.playfield.units.present();

  oldMan.receiveHit(player, hit(Impact.Combination, { height: 32, near: 0, far: 40, damage: 0 }));
  assert.notEqual(
    stage.until(() => bubbleShown(stage) === 'old-man/bubble-damn-kids'),
    null,
  );
  assert.equal(stage.player.health, FULL);
});

test('left in peace he pays 500 as he leaves; struck, he pays nothing', () => {
  for (const [struck, points] of [
    [false, 500],
    [true, 0],
  ]) {
    const stage = startCast({ cast: [{ preset: 'old-man-from-right', x: 260 }] });
    const [player, oldMan] = stage.game.playfield.units.present();

    if (struck) {
      oldMan.receiveHit(
        player,
        hit(Impact.Combination, { height: 32, near: 0, far: 40, damage: 0 }),
      );
      stage.update(20);
    }

    stage.timeout(KIND);
    assert.notEqual(
      stage.until(() => !stage.present(KIND)),
      null,
      'he walks off',
    );
    assert.equal(stage.game.session.active.score, points);
  }
});

test('Bingo Avenue has an old man out for a walk', () => {
  const stage = startStreet({ streetIndex: 12 });

  assert.notEqual(
    stage.until(() => stage.present(KIND)),
    null,
  );
});

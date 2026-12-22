import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../../dist/parameters.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';

const FULL = GameParameters.player.maxHealth;
const pair = () =>
  startCast({
    cast: [
      { preset: 'cat-lady-from-right', x: 300 },
      { preset: 'cat', x: 240 },
    ],
  });
const score = (stage) => stage.game.session.active.score;

test('the cat runs up and leaps at the player: a scratch costs a tooth', () => {
  const stage = pair();

  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
  );
  assert.equal(stage.player.health, FULL - 1);
  assert.ok(stage.first('cat').shownPose.image.startsWith('cat/'));
});

test('the lady goes after her cat, grabs for it and misses, and harms nobody', () => {
  const stage = pair();
  let grabbed = false;
  let nearest = Infinity;

  for (let turn = 0; turn < 300; turn++) {
    stage.update();
    grabbed ||= stage.first('cat-lady').shownPose?.image?.includes('grab-');
    nearest = Math.min(nearest, Math.abs(stage.first('cat-lady').x - stage.first('cat').x));
  }

  assert.ok(nearest < 30, "she got within arm's reach of it");
  assert.equal(grabbed, true, 'and grabbed');
  assert.equal(stage.present('cat'), true, 'and missed');
  assert.equal(stage.first('cat-lady').health, 3);
});

test('caught with the low grab, the cat pays 1000 and both go home; the lady adds 500', () => {
  const stage = pair();
  const [player, , cat] = stage.game.playfield.units.present();

  assert.equal(cat.state.role, 'cat');
  cat.whenGrabbed(player);
  assert.equal(score(stage), 1000);
  cat.whenGrabbed(player);
  assert.equal(score(stage), 1000, 'once');

  assert.notEqual(
    stage.until(() => !stage.present('cat') && !stage.present('cat-lady'), 900),
    null,
    'they leave',
  );
  assert.equal(score(stage), 1500);
});

test('a cat that has been hit pays nothing when caught, and neither does its lady', () => {
  const stage = pair();
  const [player, , cat] = stage.game.playfield.units.present();

  cat.payBlow({ stamina: 1, score: 150 });
  assert.equal(score(stage), 0, 'a blow on the cat scores nothing');
  cat.whenGrabbed(player);
  stage.until(() => !stage.present('cat-lady'), 900);
  assert.equal(score(stage), 0);
});

test('Bingo Avenue has a runaway cat and its lady after the checkpoint', () => {
  const stage = startStreet({ streetIndex: 12, checkpoint: 1 });

  assert.notEqual(
    stage.until(() => stage.present('cat') && stage.present('cat-lady')),
    null,
  );
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../../dist/parameters.js';
import { startCast, startStreet } from '../adapters/play-stage.mjs';
import { bringIn } from '../adapters/street-units.mjs';

const FULL = GameParameters.player.maxHealth;
const always = (limit) => limit - 1;

test('the pimp keeps the player at the end of his cane: a poke costs a tooth, then he steps back', () => {
  const stage = startCast({ cast: [{ preset: 'pimp', x: 300 }] });

  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
  );
  assert.equal(stage.player.health, FULL - 1);
  assert.ok(stage.first('pimp').x - stage.player.x > 56, "from beyond a briefcase's reach");
  assert.equal(stage.present('pimp-hat'), false);
});

test('from afar he throws his hat, which costs a tooth', () => {
  const stage = startCast({ cast: [{ preset: 'pimp', x: 300 }], random: always });

  assert.notEqual(
    stage.until(() => stage.present('pimp-hat')),
    null,
  );
  assert.notEqual(
    stage.until(() => stage.player.health < FULL),
    null,
  );
  assert.equal(stage.player.health, FULL - 1);
});

test('a girl walks up and swings her handbag, and from afar throws a shoe', () => {
  const close = startCast({ cast: [{ preset: 'street-girl-from-right', x: 300 }] });

  assert.notEqual(
    close.until(() => close.player.health < FULL),
    null,
  );
  assert.equal(close.player.health, FULL - 1);
  assert.equal(close.present('stiletto'), false);

  const far = startCast({ cast: [{ preset: 'street-girl-from-right', x: 300 }], random: always });

  assert.notEqual(
    far.until(() => far.present('stiletto')),
    null,
  );
});

test('when the pimp goes down his girls walk out on him', () => {
  const stage = startCast({
    cast: [
      { preset: 'street-girl-from-right', x: 320 },
      { preset: 'pimp', x: 300 },
    ],
  });

  stage.update(10);
  assert.equal(stage.present('street-girl'), true);
  stage.first('pimp').health = 0;
  assert.notEqual(
    stage.until(() => !stage.present('pimp'), 900),
    null,
    'he is gone',
  );
  assert.notEqual(
    stage.until(() => !stage.present('street-girl'), 900),
    null,
    'and so is she',
  );
});

test('a girl who arrives after a pimp went down stays and fights', () => {
  const stage = startCast({ cast: [{ preset: 'pimp', x: 300 }] });

  stage.update(10);
  stage.first('pimp').health = 0;
  assert.notEqual(
    stage.until(() => !stage.present('pimp'), 900),
    null,
  );
  bringIn(stage.game, 'street-girl-from-right', { at: 300 });
  assert.notEqual(
    stage.until(() => stage.player.health < FULL, 900),
    null,
    'she swings at him',
  );
  assert.equal(stage.present('street-girl'), true);
});

test('the Strip has a pimp and a girl', () => {
  const stage = startStreet({ streetIndex: 11, checkpoint: 1 });

  assert.notEqual(
    stage.until(() => stage.present('pimp') || stage.present('street-girl'), 2000),
    null,
  );
});

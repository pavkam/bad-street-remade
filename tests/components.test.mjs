import { test } from 'node:test';
import assert from 'node:assert/strict';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { bringIn } from './adapters/street-units.mjs';

test('components own independent entity, audio, camera and high-score records', () => {
  const first = createGame();
  const second = createGame();
  const previous = second.playfield.units.player.x;

  first.playfield.units.player.x = 511;
  first.audio.music[0].heard.pitch = 1234;
  first.playfield.camera.worldColumn = 9;
  assert.throws(() => {
    first.highScores.rows[0].name = 'ZZZ';
  }, TypeError);

  assert.equal(second.playfield.units.player.x, previous);
  assert.notEqual(first.playfield.units.player, second.playfield.units.player);
  assert.notEqual(second.audio.music[0].heard.pitch, 1234);
  assert.equal(second.playfield.camera.worldColumn, 0);
  assert.notEqual(first.highScores.leader, second.highScores.leader);
});

test('each game owns its held buttons and pending key presses', () => {
  const host = testHost();
  const first = createGame(host);
  const second = createGame(host);

  first.keyboard.press('Enter');
  assert.equal(first.readFire(), true);
  assert.equal(second.readFire(), false);
  assert.equal(second.pollKey(), undefined);
  assert.equal(first.pollKey(), '\r');
  assert.equal(createGame().readFire(), false);
});

test('an arrow or a blow pressed in the same turn does not swallow the way out', () => {
  const game = createGame(testHost());

  game.keyboard.press('ArrowUp');
  game.keyboard.press('Escape');
  game.keyboard.press('ArrowLeft');
  game.keyboard.press('Enter');
  assert.equal(game.pollKey(), 'Escape');
  assert.equal(game.pollKey(), undefined);
});

test('the timer and key polls share elapsed sound ticks only while sound is running', (t) => {
  const host = testHost();
  const { clock } = host;
  const game = createGame(host);
  const tick = t.mock.method(game.audio, 'tick');

  clock.tick = 20;
  game.serviceSoundTimer();
  game.startSoundTimer();
  game.pollKey();
  assert.equal(tick.mock.callCount(), 0);

  clock.tick += 3;
  game.pollKey();
  game.serviceSoundTimer();
  assert.equal(tick.mock.callCount(), 3);

  clock.tick++;
  game.serviceSoundTimer();
  game.pollKey();
  assert.equal(tick.mock.callCount(), 4);

  game.stop();
  clock.tick++;
  game.serviceSoundTimer();
  assert.equal(tick.mock.callCount(), 4);
});

test('each playfield keeps its street when the session moves on', () => {
  const game = createGame();
  const unit = bringIn(game, 'player');
  const next = game.newGame(1);

  assert.equal('session' in unit.game, false);
  assert.equal('street' in unit.game.play, false);
  assert.equal('kinds' in unit.game, false);
  const first = game.playfield;

  assert.equal(unit.game.play.enemyReach, first.street.enemyReach);
  game.startSession(next);
  const second = game.loadStreet();

  assert.notEqual(first, second);
  assert.notEqual(first.units, second.units);
  assert.notEqual(first.camera, second.camera);
  assert.equal(first.encounter.status, 'cancelled');
  assert.equal(first.units.present().length, 0);
  assert.equal(unit.game.play.enemyReach, first.street.enemyReach);
  assert.equal(second.street, game.streets[1]);
  assert.equal(bringIn(game, 'player').game.play.enemyReach, second.street.enemyReach);
});

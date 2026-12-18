import { maskOf } from './adapters/buttons.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { progressOf, setProgress, useMode } from './adapters/session-probe.mjs';
import { bringIn } from './adapters/street-units.mjs';

test('components own independent entity, audio, camera and high-score records', () => {
  const first = createGame();
  const second = createGame();
  const previous = second.units.player.x;

  first.units.player.x = 511;
  first.audio.music[0].heard.pitch = 1234;
  first.camera.worldColumn = 9;
  first.highScores.rows[0].name = 'ZZZ';

  assert.equal(second.units.player.x, previous);
  assert.notEqual(first.units.player, second.units.player);
  assert.notEqual(second.audio.music[0].heard.pitch, 1234);
  assert.equal(second.camera.worldColumn, 0);
  assert.notEqual(first.highScores.rows[0].name, second.highScores.rows[0].name);
});

test('player switching exchanges complete records and copies the incoming progress to both records', () => {
  const world = createGame();

  useMode(world, 2);
  const session = world.session;

  assert.equal(session.playerCount, 2);
  session.turn = 'first';
  Object.assign(session.active, {
    lives: 4,
    streetId: 2,
    checkpoint: 3,
  });
  setProgress(session.active, 7);
  Object.assign(session.alternate, {
    lives: 2,
    streetId: 8,
    checkpoint: 1,
  });
  setProgress(session.alternate, 9);
  const outgoing = session.active;
  const incoming = session.alternate;

  assert.equal(session.passTurn(), true);
  assert.equal(session.active, incoming);
  assert.equal(session.alternate, outgoing);
  assert.equal(session.activePlayerOrdinal, 2);
  assert.equal(session.active.streetId, 8);
  assert.equal(session.alternate.streetId, 2);
  assert.equal(progressOf(session.active), 9);
  assert.equal(progressOf(session.alternate), 9);
  useMode(world, 0);
  assert.equal(world.session.isDemo, true);
});

test('each game owns its held buttons and pending key presses', () => {
  const { environment } = testHost();
  const first = createGame({}, environment);
  const second = createGame({}, environment);

  first.keyboard.press('Enter');
  assert.equal(first.readFire(), true);
  assert.equal(second.readFire(), false);
  assert.equal(second.pollKey(), undefined);
  assert.equal(first.pollKey(), '\r');
  assert.equal(createGame().readFire(), false);
});

test('a poll gives the last press, works every hotkey and leaves the held buttons alone', () => {
  const { environment, speaker } = testHost();
  const game = createGame({}, environment);
  const { keyboard } = game;
  const poll = () => game.pollKey();

  keyboard.press('Enter', '\r');
  keyboard.press('Numpad5', '5');
  keyboard.release('Enter');
  assert.equal(maskOf(keyboard.heldButtons()), 0);
  assert.equal(poll(), '5');

  for (let count = 0; count < 15; count++) {
    keyboard.press('F1');
  }

  keyboard.press('F2');
  keyboard.press('ArrowLeft');
  assert.equal(keyboard.pendingCount, 17);
  assert.equal(game.audio.soundEnabled, true);
  assert.equal(game.audio.musicEnabled, true);
  assert.equal(speaker.requests.length, 0);
  assert.equal(maskOf(keyboard.heldButtons()), 4);
  assert.equal(poll(), 'ArrowLeft');
  assert.deepEqual(
    speaker.requests.map(({ kind }) => kind),
    Array(16).fill('silence'),
  );
  assert.equal(game.audio.soundEnabled, false);
  assert.equal(game.audio.musicEnabled, false);
  keyboard.release('ArrowLeft');
  keyboard.press('KeyA', 'a');
  keyboard.press('KeyZ', 'z');
  assert.equal(poll(), 'Z');
  assert.equal(poll(), undefined);
});

test('the timer and key polls share elapsed sound ticks only while sound is running', (t) => {
  const { environment, clock } = testHost();
  const game = createGame({}, environment);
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

test('units follow the active street without receiving the session', () => {
  const game = createGame();
  const unit = bringIn(game, 'player');
  const next = game.newGame(1, 2);

  assert.equal('session' in unit.game, false);
  assert.equal(unit.game.play.street, game.street);
  game.startSession(next);
  assert.equal(game.street.id, 2);
  assert.equal(unit.game.play.street, game.street);
});

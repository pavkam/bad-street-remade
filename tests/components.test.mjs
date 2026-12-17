import { maskOf } from './adapters/buttons.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../dist/game.js';
import { testHost } from '../dist/testing.js';
import { modeOfCount, progressOf, setProgress } from './adapters/session-probe.mjs';
import { pendingKeys } from './adapters/engine-views.mjs';

test('components own independent entity, audio, camera and high-score records', () => {
  const first = new Game();
  const second = new Game();
  const previous = second.slots.items[0].x;

  first.slots.items[0].x = 511;
  first.audio.music[0].heard.pitch = 1234;
  first.camera.worldColumn = 9;
  first.highScores.rows[0].name = 'ZZZ';

  assert.equal(second.slots.items[0].x, previous);
  assert.notEqual(first.slots.items[0], second.slots.items[0]);
  assert.notEqual(second.audio.music[0].heard.pitch, 1234);
  assert.equal(second.camera.worldColumn, 0);
  assert.notEqual(first.highScores.rows[0].name, second.highScores.rows[0].name);
});

test('player switching exchanges complete records and preserves the original progress-copy quirk', () => {
  const world = new Game();

  world.useMode(modeOfCount(2));
  const session = world.session;

  assert.deepEqual(session.mode, { kind: 'players', count: 2 });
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

  assert.equal(session.switchPlayerState(), true);
  assert.equal(session.active, incoming);
  assert.equal(session.alternate, outgoing);
  assert.equal(session.activePlayerOrdinal, 2);
  assert.equal(session.active.streetId, 8);
  assert.equal(session.alternate.streetId, 2);
  assert.equal(progressOf(session.active), 9);
  assert.equal(progressOf(session.alternate), 9);
  world.useMode(modeOfCount(0));
  assert.deepEqual(world.session.mode, { kind: 'demo' });
});

test('a poll gives the last press, works every hotkey and leaves the held buttons alone', () => {
  const host = testHost();
  const game = new Game({}, host.environment);
  const { keyboard } = game;

  keyboard.press('Enter', '\r');
  keyboard.press('Numpad5', '5');
  keyboard.release('Enter');
  assert.equal(maskOf(game.input.heldButtons), 0);
  assert.equal(keyboard.pollKeys(), '5');

  for (let count = 0; count < 15; count++) {
    keyboard.press('F1');
  }

  keyboard.press('F2');
  keyboard.press('ArrowLeft');
  assert.equal(pendingKeys(keyboard), 17);
  assert.equal(maskOf(game.input.heldButtons), 4);
  assert.equal(keyboard.pollKeys(), 'ArrowLeft');
  assert.deepEqual(
    host.speaker.requests.map(({ kind }) => kind),
    Array(16).fill('silence'),
  );
  assert.equal(game.audio.soundEnabled, false);
  assert.equal(game.audio.musicEnabled, false);
  keyboard.release('ArrowLeft');
  keyboard.press('KeyA', 'a');
  keyboard.press('KeyZ', 'z');
  assert.equal(keyboard.pollKeys(), 'Z');
  assert.equal(keyboard.pollKeys(), undefined);
});

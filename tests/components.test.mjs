import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameComponents } from '../dist/game/components.js';
import { passedStageDigitOf, progressOf } from './adapters/session-probe.mjs';

test('components own independent entity, audio, camera and high-score records', () => {
  const first = new GameComponents();
  const second = new GameComponents();
  const previous = second.entities.items[0].x;

  first.entities.items[0].x = 511;
  first.audio.tracks[0].frequencyHz = 1234;
  first.camera.worldColumn = 9;
  first.highScores.entries[0].name = 'ZZZ';

  assert.equal(second.entities.items[0].x, previous);
  assert.notEqual(first.entities.items[0], second.entities.items[0]);
  assert.notEqual(first.audio.tracks[0], second.audio.tracks[0]);
  assert.equal(second.camera.worldColumn, 0);
  assert.notEqual(first.highScores.entries[0].name, second.highScores.entries[0].name);
});

test('player switching exchanges complete records and preserves the original progress-copy quirk', () => {
  const world = new GameComponents();
  const session = world.session;

  session.playerCount = 2;
  assert.deepEqual(session.mode, { kind: 'players', count: 2 });
  session.activePlayerOrdinal = 1;
  Object.assign(session.active, {
    lives: 4,
    passedStageDigit: passedStageDigitOf(7),
    variant: 2,
    difficulty: 3,
  });
  Object.assign(session.alternate, {
    lives: 2,
    passedStageDigit: passedStageDigitOf(9),
    variant: 8,
    difficulty: 1,
  });
  const outgoing = session.active;
  const incoming = session.alternate;

  assert.equal(session.switchPlayerState(), true);
  assert.equal(session.active, incoming);
  assert.equal(session.alternate, outgoing);
  assert.equal(session.activePlayerOrdinal, 2);
  assert.equal(session.active.variant, 8);
  assert.equal(session.alternate.variant, 2);
  assert.equal(progressOf(session.active), 9);
  assert.equal(progressOf(session.alternate), 9);
  session.playerCount = 0;
  assert.deepEqual(session.mode, { kind: 'attract' });
});

test('keyboard buffering retains held controls on overflow and queued keys after Ctrl-X', () => {
  const game = new GameComponents();
  const { keyboard } = game;
  let silences = 0;
  const poll = () =>
    keyboard.pollKeysAndHotkeys({
      silence() {
        silences++;
      },
    });

  game.input.activeLowControls = 31;
  keyboard.press('Enter', '\r');
  keyboard.press('Numpad5', '5');
  keyboard.release('Enter');
  assert.equal(keyboard.readActiveLowControls(), 31);
  assert.deepEqual(poll(), { exited: false, key: '5' });

  for (let count = 0; count < 15; count++) {
    keyboard.press('F1');
  }

  keyboard.press('ArrowLeft', '3');
  keyboard.press('F2');
  assert.equal(keyboard.pending, 15);
  assert.equal(keyboard.readActiveLowControls(), 27);
  assert.deepEqual(poll(), { exited: false, key: 'F1' });
  assert.equal(silences, 15);
  keyboard.release('ArrowLeft');
  keyboard.press('KeyA', 'a');
  keyboard.press('KeyZ', 'z');
  assert.deepEqual(poll(), { exited: false, key: 'Z' });
  keyboard.press('ControlLeft');
  keyboard.press('KeyX', '\x18');
  keyboard.press('F2');
  assert.deepEqual(poll(), { exited: true, exitCode: 255 });
  assert.equal(keyboard.pending, 1);
  assert.deepEqual(poll(), { exited: false, key: 'F2' });
  assert.equal(silences, 16);
});

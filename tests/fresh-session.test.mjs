import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { STEP_MS } from '../dist/timing.js';
import { testHost } from '../dist/testing/test-host.js';
import { purseProgress } from '../dist/units/enemies/granny.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

test('a new game has not started: a demo, with nothing scored, no lives and no clock', () => {
  const { session } = createGame();
  const { active } = session;

  assert.equal(session.isDemo, true);
  assert.equal(session.secondsRemaining, 0);
  assert.equal(session.millisecondsToNextSecond, 0);
  assert.equal(active.stage, 'not-started');
  assert.equal(active.score, 0);
  assert.equal(active.lives, 0);
  assert.equal(active.streetIndex, 0);
  assert.equal(active.checkpoint, 0);
  assert.equal(active.stageNumber, 1);
  assert.deepEqual(active.unitProgress(purseProgress), { progress: 0, lastSeen: 0 });
});

test('a new game owns its state, has nobody in the street and starts with its sounds on', () => {
  const first = createGame();
  const second = createGame();

  assert.equal(first.audio.soundEnabled, true);
  assert.equal(first.audio.musicEnabled, true);
  assert.deepEqual(first.playfield.units.present(), []);
  assert.equal(first.playfield.units.player.health, 0);
  first.playfield.units.player.health = 9;
  first.session.active.score = 12;
  assert.notEqual(first.playfield.units.player, second.playfield.units.player);
  assert.equal(second.playfield.units.player.health, 0);
  assert.equal(second.session.active.score, 0);
});

test('the menu opens with the first three streets and starts the demo after nine idle seconds', async () => {
  const host = testHost();
  const { renderer } = host;
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  assert.equal(game.lobby.furthestStage, 2);
  const demo = await game.lobby.choose();

  // The first wait displays the menu. The idle clock starts there.
  assert.equal((host.clock.tick - 1) * STEP_MS, 9_000);
  assert.equal(renderer.presented, 1);
  assert.equal(demo.isDemo, true);
  assert.equal(demo.demoMillisecondsLeft, 25_000);
});

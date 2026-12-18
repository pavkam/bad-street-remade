import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { setScore, useMode } from './adapters/session-probe.mjs';
import { replayClock } from './replays/clock.mjs';
import { STAND_IN_DISPLAY, standInNumbers } from './adapters/stand-in-artwork.mjs';

const expected = JSON.parse(readFileSync(new URL('./fixtures/hud-frames.json', import.meta.url)));

// The pictures, drawn from stand-in artwork, and the ticks they were presented at.
// Enter the first street with normal menu input before exercising each panel on that scene.
test(`both player panels, stamina and low-time warning on the street`, async () => {
  const ready = Symbol('first gameplay frame');
  const clock = replayClock();
  let frame;
  const game = createGame(STAND_IN_DISPLAY, {
    clock,
    randomInteger: () => 0,
    speaker: { playTones() {}, playNoise() {}, silence() {} },
    async waitMilliseconds() {},
    async yieldInput() {
      assert.fail('unexpected input wait');
    },
    present(picture) {
      frame = createHash('sha256').update(standInNumbers(picture.pixels)).digest('hex');
    },
    onBoundary(name, current) {
      if (name === 'menu.ready') {
        current.keyboard.press('Digit3', '3');
      }

      if (name === 'stage.frame.after') {
        throw ready;
      }
    },
  });
  const observed = {};

  async function sample(name) {
    await game.renderFrame();
    observed[name] = [clock.readTick(), frame];
  }

  await assert.rejects(game.run(), (error) => error === ready);
  useMode(game, 2);
  const { session, hud, slots } = game;

  for (const player of [1, 2]) {
    session.activePlayerOrdinal = player;
    setScore(session.active, player === 1 ? 0x01_2345 : 0x09);
    session.active.stageNumber = player === 1 ? 7 : 10;
    hud.showPlayer(session.turn, { stage: session.active.stageNumber });
    hud.showTurn(session.turn, session.isTwoPlayerGame);
    hud.showPlayer(session.turn, { score: session.active.score });

    for (const lives of [0, 1, 5]) {
      session.active.lives = lives;
      hud.showPlayer(session.turn, { lives: session.active.lives });
      await sample(`player ${player} with ${lives} lives`);
    }
  }

  session.activePlayerOrdinal = 0;
  setScore(session.active, 0x99_9999);
  session.active.lives = 3;
  hud.showPlayer(session.turn, { score: session.active.score });
  hud.showPlayer(session.turn, { lives: session.active.lives });
  await sample('hidden score and lives');

  const player = slots.player;
  const opponentSlot = slots.items.findIndex(
    (actor) => actor.role !== undefined && actor !== player,
  );

  assert.ok(opponentSlot >= 0);
  const opponent = slots.items[opponentSlot];

  slots.opponent = undefined;
  hud.showStamina(player.health);
  await sample('empty opponent panel');
  slots.opponent = opponent;

  for (const health of [10, 4, 0]) {
    player.health = health;
    opponent.health = 10 - health;
    const tracked = slots.updateOpponent();

    hud.showStamina(player.health, tracked && game.units.of(tracked));
    await sample(`stamina ${health} and ${opponent.health}`);
  }

  for (const [digits, seconds] of [
    [[1, 0, 0], 100],
    [[0, 1, 0], 10],
    [[0, 0, 9], 9],
  ]) {
    session.secondsRemaining = seconds;
    hud.showTime(seconds, 'running');
    await sample(`clock ${digits.join('')}`);
  }

  for (let update = 1; update <= 6; update++) {
    hud.showTime(session.secondsRemaining, 'running');
    await sample(`warning update ${update}`);
  }

  assert.deepEqual(observed, expected);
});

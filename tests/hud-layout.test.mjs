import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { withFrozenStageCard } from './adapters/recorded/frozen-stage-card.mjs';
import { BadstrGame } from '../dist/game/controller.js';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { setScore } from './adapters/session-probe.mjs';
import { replayClock } from './replays/clock.mjs';
import { replayCanvas } from './replays/visible.mjs';
import { PROFILES } from './graphics.mjs';

const artwork = BUNDLED_ARTWORK;
const expected = JSON.parse(readFileSync(new URL('./fixtures/hud-frames.json', import.meta.url)));

// The tagged browser renderer supplied the complete RGBA frames and presentation ticks.
// Enter the first street with normal menu input before exercising each panel on that scene.
for (const graphics of PROFILES) {
  test(`both player panels, stamina and low-time warning on the ${graphics} street`, async () => {
    const ready = Symbol('first gameplay frame');
    const clock = replayClock();
    let frame;
    const canvas = replayCanvas((image) => {
      frame = createHash('sha256').update(image.data).digest('hex');
    });
    const game = new BadstrGame(artwork, {
      graphics,
      clock,
      randomInteger: () => 0,
      speaker: { playTone() {}, playNoise() {}, silence() {} },
      async waitMilliseconds() {},
      async yieldInput() {
        assert.fail('unexpected input wait');
      },
      present(bytes, mode) {
        canvas.present(bytes, mode);
      },
      onBoundary(name, current) {
        if (name === 'menu.ready') {
          current.keyboard.press('Digit4', '4');
        }

        if (name === 'stage.frame.after') {
          throw ready;
        }
      },
    });
    const observed = {};

    withFrozenStageCard(game);

    async function sample(name) {
      await game.renderFrame();
      observed[name] = [clock.readTick(), frame];
    }

    try {
      await assert.rejects(game.run(), (error) => error === ready);
      const { session, hud, entities, scenes } = game.components;

      session.playerCount = 2;

      for (const player of [1, 2]) {
        session.activePlayerOrdinal = player;
        setScore(session.active, player === 1 ? 0x01_2345 : 0x09);
        session.active.stageNumber = player === 1 ? 7 : 10;
        scenes.updateStageNumberPanels();
        hud.drawPlayerTurnLabel();
        hud.drawActivePlayerScore();

        for (const lives of [0, 1, 5]) {
          session.active.lives = lives;
          hud.drawActivePlayerLives();
          await sample(`player ${player} with ${lives} lives`);
        }
      }

      session.activePlayerOrdinal = 0;
      setScore(session.active, 0x99_9999);
      session.active.lives = 3;
      hud.drawActivePlayerScore();
      assert.equal(hud.drawActivePlayerLives(), undefined);
      await sample('hidden score and lives');

      const player = entities.player;
      const opponentSlot = entities.items.findIndex(
        (actor) => actor.role !== undefined && actor !== player,
      );

      assert.ok(opponentSlot >= 0);
      const opponent = entities.items[opponentSlot];

      hud.clearOpponentStaminaPanel();
      await sample('empty opponent panel');
      hud.opponent = opponent;

      for (const health of [10, 4, 0]) {
        player.health = health;
        opponent.health = 10 - health;
        hud.drawPlayerStamina();
        hud.updateOpponentStaminaPanel();
        await sample(`stamina ${health} and ${opponent.health}`);
      }

      hud.markTimerTileCellsDirty();

      for (const [digits, seconds] of [
        [[1, 0, 0], 100],
        [[0, 1, 0], 10],
        [[0, 0, 9], 9],
      ]) {
        session.clock.secondsRemaining = seconds;
        hud.updateStageTimerTiles();
        hud.blinkLowTimeWarning();
        await sample(`clock ${digits.join('')}`);
      }

      for (let update = 1; update <= 6; update++) {
        hud.blinkLowTimeWarning();
        await sample(`warning update ${update}`);
      }

      assert.deepEqual(observed, expected[graphics]);
    } finally {
      await canvas.dispose();
    }
  });
}

// Drives the HUD through its draws and records, after each call, the tile layers and the rectangles
// it asked to redraw, in order. Serves hud-trace.json, which pins what the HUD shows and when.
import { createHash } from 'node:crypto';
import { kindOfNumber } from './recorded/kind-numbers.mjs';
import { GameComponents } from '../../dist/game/components.js';

const sha = (bytes) =>
  createHash('sha256').update(Uint8Array.from(bytes)).digest('hex').slice(0, 16);

export function traceHud() {
  const game = new GameComponents(() => 0);
  const { session, hud, entities, renderer } = game;
  let rectangles = [];
  const invalidate = (rectangle) =>
    rectangles.push([rectangle.left, rectangle.top, rectangle.right, rectangle.bottom]);
  const trace = [];
  const note = (label, result) => {
    trace.push([
      label,
      sha(renderer.primaryTiles),
      sha(renderer.overlayTiles),
      rectangles,
      result ?? null,
    ]);
    rectangles = [];
  };

  const setScore = (score) => {
    session.active.score = [...String(score).padStart(6, '0')].map(Number);
  };

  game.entityAssets.resetEntityPool();
  game.scenes.prepareStageBackdrop(invalidate);
  note('backdrop');
  session.mode = { kind: 'players', count: 2 };

  for (const ordinal of [1, 2, 0]) {
    session.activePlayerOrdinal = ordinal;
    hud.drawPlayerTurnLabel(invalidate);
    note(`turn label ${ordinal}`);

    for (const score of [0, 7, 120, 99999, 999999]) {
      setScore(score);
      hud.drawActivePlayerScore(invalidate);
      note(`score ${ordinal} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      session.active.lives = lives;
      const bar = hud.drawActivePlayerLives(invalidate);

      // The pinned name of the cell before the bar is the original's "next cell".
      note(
        `lives ${ordinal} ${lives}`,
        bar ? { lives: bar.lives, nextCell: bar.cellBeforeBar } : 'hidden',
      );
    }
  }

  session.mode = { kind: 'players', count: 1 };
  session.activePlayerOrdinal = 1;
  hud.drawPlayerTurnLabel(invalidate);
  note('turn label single player');
  hud.drawHighScoreLeader(invalidate);
  note('leader');

  for (const seconds of [0, 5, 99, 100, 7, 120, 7]) {
    session.stageSecondsRemaining = seconds;
    hud.updateStageTimerTiles(invalidate);
    note(`clock ${seconds}`);
  }

  hud.markTimerTileCellsDirty();
  note('clock ink reset');

  for (const seconds of [30, 9, 9, 9]) {
    session.stageSecondsRemaining = seconds;
    hud.updateStageTimerTiles(invalidate);

    for (let update = 0; update < 14; update++) {
      hud.blinkLowTimeWarning(invalidate);
      note(`warning ${seconds} update ${update}`, hud.warningCountdown);
    }
  }

  // Three live actors: the player and two fighters to follow.
  for (const [slot, role] of [
    [entities.playerEntitySlot, 1],
    [1, 2],
    [2, 3],
  ]) {
    entities.items[slot].role = kindOfNumber(role);
    entities.items[slot].assetVariant = 0;
  }

  const player = entities.items[entities.playerEntitySlot];

  for (const health of [10, 7, 0, 11, 255, 3]) {
    player.health = health;
    hud.drawPlayerStamina(invalidate);
    note(`player stamina ${health}`);
  }

  hud.clearOpponentStaminaPanel(invalidate);
  note('opponent cleared');
  const opponents = entities.items
    .map((entity, slot) => [entity, slot])
    .filter(([entity, slot]) => entity.role !== undefined && slot !== entities.playerEntitySlot);

  for (const [index, [entity, slot]] of opponents.slice(0, 2).entries()) {
    hud.opponentSlot = slot;

    for (const health of [10, 6, 0, 12]) {
      entity.health = health;
      hud.updateOpponentStaminaPanel(invalidate);
      note(`opponent ${index} stamina ${health}`, [hud.opponentSlot ?? null, hud.opponentPanel]);
    }
  }

  hud.opponentSlot = undefined;

  for (let update = 0; update < 3; update++) {
    hud.updateOpponentStaminaPanel(invalidate);
    note(`opponent search ${update}`, [
      hud.opponentSlot ?? null,
      hud.opponentCountdown,
      hud.opponentPanel,
    ]);
  }

  for (const count of [1, 2]) {
    session.mode = { kind: 'players', count };
    session.stageSecondsRemaining = 45;
    hud.initializePlayerSessionState(invalidate);
    note(`start of a ${count}-player game`, [session.active.lives, session.alternate.lives]);
  }

  session.mode = { kind: 'attract' };
  hud.initializePlayerSessionState(invalidate);
  note('start of the attract demo');

  return trace;
}

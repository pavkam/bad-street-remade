// Drives the HUD through its draws and records, after each call, the tile layers and the rectangles
// it asked to redraw, in order. Serves hud-trace.json, which pins what the HUD shows and when.
import { createHash } from 'node:crypto';
import './recorded/edge-mask-row.mjs';
import { kindOfNumber } from './recorded/kind-numbers.mjs';
import { watchInvalidations } from './invalidations.mjs';
import { GameComponents } from '../../dist/game/components.js';
import { playerPanel } from '../../dist/game/ui/hud-layout.js';

const sha = (bytes) =>
  createHash('sha256').update(Uint8Array.from(bytes)).digest('hex').slice(0, 16);

const MAX_LIVES = 5;

/** The cell left of the cells the lives bar blanks (an empty bar blanks one fewer). */
function cellBeforeBar(ordinal, lives) {
  return playerPanel(ordinal).livesRight - MAX_LIVES - Number(lives > 0) - 1;
}

export function traceHud(afterCall) {
  const game = new GameComponents(() => 0);
  const { session, hud, entities, renderer } = game;
  let rectangles = [];
  const invalidate = (rectangle) =>
    rectangles.push([rectangle.left, rectangle.top, rectangle.right, rectangle.bottom]);

  watchInvalidations(game, invalidate);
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
    afterCall?.(label, game);
  };

  const setScore = (score) => {
    session.active.score = score;
  };

  game.entityAssets.resetEntityPool();
  game.scenes.prepareStageBackdrop();
  note('backdrop');
  session.mode = { kind: 'players', count: 2 };

  for (const ordinal of [1, 2, 0]) {
    session.activePlayerOrdinal = ordinal;
    hud.drawPlayerTurnLabel();
    note(`turn label ${ordinal}`);

    for (const score of [0, 7, 120, 99999, 999999]) {
      setScore(score);
      hud.drawActivePlayerScore();
      note(`score ${ordinal} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      session.active.lives = lives;
      const bar = hud.drawActivePlayerLives();

      // The pinned name of the cell before the bar is the original's "next cell"; the game no longer
      // reports it (the time bonus stopped reading it, see PlayerScore), so it is derived here.

      note(
        `lives ${ordinal} ${lives}`,
        bar ? { lives: bar.lives, nextCell: cellBeforeBar(ordinal, lives) } : 'hidden',
      );
    }
  }

  session.mode = { kind: 'players', count: 1 };
  session.activePlayerOrdinal = 1;
  hud.drawPlayerTurnLabel();
  note('turn label single player');
  hud.drawHighScoreLeader();
  note('leader');

  for (const seconds of [0, 5, 99, 100, 7, 120, 7]) {
    session.clock.secondsRemaining = seconds;
    hud.updateStageTimerTiles();
    note(`clock ${seconds}`);
  }

  hud.markTimerTileCellsDirty();
  note('clock ink reset');

  for (const seconds of [30, 9, 9, 9]) {
    session.clock.secondsRemaining = seconds;
    hud.updateStageTimerTiles();

    for (let update = 0; update < 14; update++) {
      hud.blinkLowTimeWarning();
      note(`warning ${seconds} update ${update}`, hud.warningCountdown);
    }
  }

  // Three live actors: the player and two fighters to follow.
  for (const [slot, role] of [
    [entities.player.slot, 1],
    [1, 2],
    [2, 3],
  ]) {
    entities.items[slot].role = kindOfNumber(role);
    entities.items[slot].assetVariant = 0;
  }

  const player = entities.player;

  for (const health of [10, 7, 0, 11, 255, 3]) {
    player.health = health;
    hud.drawPlayerStamina();
    note(`player stamina ${health}`);
  }

  hud.clearOpponentStaminaPanel();
  note('opponent cleared');
  const opponents = entities.items
    .map((entity, slot) => [entity, slot])
    .filter(([entity]) => entity.role !== undefined && entity !== entities.player);

  for (const [index, [entity]] of opponents.slice(0, 2).entries()) {
    hud.opponent = entity;

    for (const health of [10, 6, 0, 12]) {
      entity.health = health;
      hud.updateOpponentStaminaPanel();
      note(`opponent ${index} stamina ${health}`, [hud.opponent?.slot ?? null, hud.opponentPanel]);
    }
  }

  hud.opponent = undefined;

  for (let update = 0; update < 3; update++) {
    hud.updateOpponentStaminaPanel();
    note(`opponent search ${update}`, [
      hud.opponent?.slot ?? null,
      hud.opponentCountdown,
      hud.opponentPanel,
    ]);
  }

  for (const count of [1, 2]) {
    session.mode = { kind: 'players', count };
    session.clock.secondsRemaining = 45;
    game.match.startGame();
    note(`start of a ${count}-player game`, [session.active.lives, session.alternate.lives]);
  }

  session.mode = { kind: 'attract' };
  game.match.startGame();
  note('start of the attract demo');

  return trace;
}

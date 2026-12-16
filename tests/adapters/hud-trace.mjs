// Drives the HUD through its draws and records, after each call, the tile layers. Serves
// hud-trace.json, which pins what the HUD shows and when.
import { createHash } from 'node:crypto';
import { Ink } from '../../dist/game/rendering/palette.js';
import './recorded/edge-mask-row.mjs';
import { planeWithHud } from './recorded/planes-of-hud.mjs';
import { kindOfNumber } from './recorded/kind-numbers.mjs';
import { GameComponents } from '../../dist/game/components.js';
import { PANELS } from '../../dist/game/ui/hud-layout.js';
import { cellOf } from './recorded/hud-cells.mjs';
import { fontTiles } from '../../dist/game/ui/font.js';
import { Screen } from '../../dist/game/rendering/screen.js';
import { opponentPanelState } from './session-probe.mjs';

const sha = (bytes) =>
  createHash('sha256').update(Uint8Array.from(bytes)).digest('hex').slice(0, 16);

const MAX_LIVES = 5;
/** Where the recordings put the turn label of a turn that belonged to no player: the fifth row, column 35. */
const UNASSIGNED_TURN_CELL = 4 * Screen.tileColumns + 35;

/** The cell left of the cells the lives bar blanks (an empty bar blanks one fewer). */
function cellBeforeBar(ordinal, lives) {
  return (
    cellOf(PANELS[ordinal === 1 ? 'first' : 'second'].livesRight) -
    MAX_LIVES -
    Number(lives > 0) -
    1
  );
}

export function traceHud(afterCall) {
  const game = new GameComponents({ randomInteger: () => 0 });
  const { session, hud, entities, renderer } = game;
  const trace = [];
  // The recordings' last turn belonged to no player and left its label on the plane for every row after
  // it; the game has no such turn (a game sets the first player's before any frame is shown), so the
  // trace puts the label there once its rows are done.
  let afterUnassignedTurn = false;
  const plane = () => {
    const cells = planeWithHud(renderer);

    if (afterUnassignedTurn) {
      cells.splice(UNASSIGNED_TURN_CELL, 7, ...fontTiles('0UP  S»'));
    }

    return cells;
  };

  const note = (label, result) => {
    trace.push([label, sha(plane()), result ?? null]);
    afterCall?.(label, game);
  };

  const setScore = (score) => {
    session.active.score = score;
  };

  game.spawner.resetEntityPool();
  game.beginScreen(Ink.blue);
  note('backdrop');
  session.mode = { kind: 'players', count: 2 };

  for (const ordinal of [1, 2]) {
    session.activePlayerOrdinal = ordinal;
    hud.showPlayerTurnLabel();
    note(`turn label ${ordinal}`);

    for (const score of [0, 7, 120, 99999, 999999]) {
      setScore(score);
      hud.showActivePlayerScore();
      note(`score ${ordinal} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      session.active.lives = lives;
      hud.showActivePlayerLives();

      // The pinned name of the cell before the bar is the original's "next cell"; the game no longer
      // reports it (the time bonus stopped reading it, see PlayerScore), so it is derived here.

      note(
        `lives ${ordinal} ${lives}`,
        ordinal === 0 ? 'hidden' : { lives, nextCell: cellBeforeBar(ordinal, lives) },
      );
    }
  }

  // The recordings' last turn was the unassigned one (none), which ended the first player's turn label;
  // the game has no such turn, so the trace ends it here and the rows after it show what they showed.
  game.renderer.hudShown.panels.first.turnLabel = false;
  afterUnassignedTurn = true;
  session.mode = { kind: 'players', count: 1 };
  session.activePlayerOrdinal = 1;
  hud.showPlayerTurnLabel();
  note('turn label single player');
  hud.showHighScoreLeader();
  note('leader');

  for (const seconds of [0, 5, 99, 100, 7, 120, 7]) {
    session.clock.secondsRemaining = seconds;
    hud.showClock();
    note(`clock ${seconds}`);
  }

  hud.resetClockFlash();
  note('clock ink reset');

  for (const seconds of [30, 9, 9, 9]) {
    session.clock.secondsRemaining = seconds;
    hud.showClock();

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

  // The recordings' drawing ignored a stamina beyond the gauge; the game shows a full gauge for it, so
  // the trace offers the game what the gauge held instead, and its row shows that.
  const MOST = 10;
  let held = MOST;

  for (const health of [10, 7, 0, 11, 255, 3]) {
    held = health <= MOST ? health : held;
    player.health = held;
    hud.showPlayerStamina();

    note(`player stamina ${health}`);
  }

  hud.clearOpponentStaminaPanel();
  note('opponent cleared');
  const opponents = entities.items
    .map((entity, slot) => [entity, slot])
    .filter(([entity]) => entity.role !== undefined && entity !== entities.player);

  for (const [index, [entity]] of opponents.slice(0, 2).entries()) {
    hud.opponent = entity;

    held = MOST;

    for (const health of [10, 6, 0, 12]) {
      held = health <= MOST ? health : held;
      entity.health = held;
      hud.updateOpponentStaminaPanel();

      note(`opponent ${index} stamina ${health}`, [
        hud.opponent?.slot ?? null,
        opponentPanelState(hud),
      ]);
    }
  }

  hud.opponent = undefined;

  for (let update = 0; update < 3; update++) {
    hud.updateOpponentStaminaPanel();
    note(`opponent search ${update}`, [
      hud.opponent?.slot ?? null,
      hud.opponentCountdown,
      opponentPanelState(hud),
    ]);
  }

  for (const count of [1, 2]) {
    session.mode = { kind: 'players', count };
    session.clock.secondsRemaining = 45;
    game.match.startGame(game.match.players.mode);
    note(`start of a ${count}-player game`, [session.active.lives, session.alternate.lives]);
  }

  session.mode = { kind: 'attract' };
  game.match.startGame(game.match.players.mode);
  note('start of the attract demo');

  return trace;
}

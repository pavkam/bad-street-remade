// Drives the status panel through its calls and records, after each, what it shows (its values,
// HudShown) and the digest of its rows of the composed picture. Serves hud-panel-values.json and
// hud-panel-pictures.json; the stage label and the opponent panel serve hud-panel-labels.json and
// hud-panel-opponent.json.
import { createHash } from 'node:crypto';
import { GameComponents } from '../../../dist/game/components.js';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { BUNDLED_ARTWORK } from '../../../dist/resources.js';
import { composePicture } from '../../../dist/game/rendering/scene/compose.js';
import { createVideoBuffers } from '../../../dist/game/rendering/video-buffers.js';
import { Screen } from '../../../dist/game/rendering/screen.js';
import { standingOf } from '../../../dist/game/entities/street-room.js';
import { PANEL_ROWS } from '../../../dist/game/ui/hud-layout.js';
import { setOpponentPanel, setStageNumber } from '../../adapters/session-probe.mjs';

/** The panel's pictures by the name the artwork gives them. */
const hudPictures = new Map(
  [...BUNDLED_ARTWORK.hud].map(([name, picture]) => [`hud/${name}`, picture]),
);

/** The most segments a stamina gauge shows; a stamina above it shows the last one it held. */
const MOST = 10;

/** What the panel shows now, as plain values. */
export function shownBy(hud) {
  const shown = hud.game.renderer.hudShown;

  return {
    labelsBuilt: shown.labelsBuilt,
    clock: shown.clockText(),
    clockSeconds: shown.clockSeconds,
    clockDark: shown.clockDark,
    stageNumber: shown.stageNumber === undefined ? null : { ...shown.stageNumber },
    unassignedTurn: shown.unassignedTurn,
    playerGauge: shown.playerGauge ?? null,
    opponentGauge: shown.opponentGauge ?? null,
    first: { ...shown.panels.first },
    second: { ...shown.panels.second },
    leaderName: shown.leaderName ?? null,
  };
}

export function captureHudPanel() {
  const game = new GameComponents(() => 0);
  const { session, hud, entities, renderer } = game;
  const values = [];
  const pictures = {};
  const buffers = createVideoBuffers();
  const note = (label, result) => {
    values.push([label, shownBy(hud), result ?? null]);
    renderer.glyphs = BUNDLED_ARTWORK.glyphs;
    composePicture(renderer, hudPictures, buffers);
    pictures[label] = createHash('sha256')
      .update(buffers.video.subarray(0, PANEL_ROWS * Screen.tileSize * Screen.width))
      .digest('hex');
  };

  game.entityAssets.resetEntityPool();
  game.scenes.prepareStageBackdrop();
  // The panel's words are built with the scene; its calls come after.
  game.scenes.buildHudTileTemplate();
  note('backdrop');
  session.mode = { kind: 'players', count: 2 };

  for (const ordinal of [1, 2, 0]) {
    session.activePlayerOrdinal = ordinal;
    hud.showPlayerTurnLabel();
    note(`turn label ${ordinal}`);

    for (const score of [0, 7, 120, 99999, 999999]) {
      session.active.score = score;
      hud.showActivePlayerScore();
      note(`score ${ordinal} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      session.active.lives = lives;
      const bar = hud.showActivePlayerLives();

      note(`lives ${ordinal} ${lives}`, bar ? { lives: bar.lives } : 'hidden');
    }
  }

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
    [entities.player.slot, EntityKind.Mafioso],
    [1, EntityKind.BasketBaller],
    [2, EntityKind.MafiosoBlade],
  ]) {
    entities.items[slot].role = role;
    entities.items[slot].assetVariant = 0;
  }

  const player = entities.player;
  let held = MOST;

  // A stamina beyond the gauge shows the gauge as it was: the trace offers what the gauge held.
  for (const health of [10, 7, 0, 11, 255, 3]) {
    held = health <= MOST ? health : held;
    player.health = held;
    hud.showPlayerStamina();
    note(`player stamina ${health}`);
  }

  hud.clearOpponentStaminaPanel();
  note('opponent cleared');
  const opponents = entities.items.filter(
    (entity) => entity.role !== undefined && entity !== entities.player,
  );

  for (const [index, entity] of opponents.slice(0, 2).entries()) {
    hud.opponent = entity;
    held = MOST;

    for (const health of [10, 6, 0, 12]) {
      held = health <= MOST ? health : held;
      entity.health = held;
      hud.updateOpponentStaminaPanel();
      note(`opponent ${index} stamina ${health}`, hud.opponent?.slot ?? null);
    }
  }

  hud.opponent = undefined;

  for (let update = 0; update < 3; update++) {
    hud.updateOpponentStaminaPanel();
    note(`opponent search ${update}`, [hud.opponent?.slot ?? null, hud.opponentCountdown]);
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

  return { values, pictures };
}

/** What the five actors stand as: a fighter, a prop, a wide body, a fighter, a prop; the panel follows only fighters. */
const STANDINGS = [
  standingOf('tall', 0),
  standingOf('prop'),
  standingOf('wide'),
  standingOf('tall', 0),
  standingOf('prop'),
];

const digestOf = (rows) => ({
  rows: rows.length,
  digest: createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
});

/** What the panel and the screen's text show once the stage's start message is prepared, for each player, mode and stage number. */
export function captureStageLabels() {
  const rows = [];

  for (const ordinal of [0, 1, 2]) {
    for (const mode of ['attract', 'players']) {
      for (let number = 0; number < 100; number++) {
        const game = new GameComponents();
        const { session, scenes, renderer } = game;

        session.mode = mode === 'attract' ? { kind: 'attract' } : { kind: 'players', count: 2 };
        session.activePlayerOrdinal = ordinal;
        setStageNumber(session.active, number);
        const drawn = scenes.prepareStageStartMessage();

        rows.push([
          ordinal,
          mode,
          number,
          drawn,
          shownBy(game.hud),
          renderer.backdrop.texts.map(({ column, row, text, colour }) => [
            column,
            row,
            text,
            colour,
          ]),
        ]);
      }
    }
  }

  return digestOf(rows);
}

/** What the opponent's panel shows for each set of live actors, followed actor, previous one and countdown. */
export function captureOpponentPanel() {
  const rows = [];

  for (const liveMask of [0, 1, 2, 5, 17, 31]) {
    for (const slot of [255, 0, 1, 3, 4, 5]) {
      for (const previous of [255, 0, 3]) {
        // The panel is blank exactly while the previous slot is none: the other pairs no play reaches.
        for (const countdown of [0, 3]) {
          const game = new GameComponents();
          const { hud, entities } = game;

          for (let index = 0; index < 5; index++) {
            const actor = entities.items[index];

            actor.role = (liveMask >> index) & 1 ? EntityKind.MafiosoBlade : undefined;
            actor.standing = STANDINGS[index];
            actor.health = 6;
          }

          setOpponentPanel(hud, { slot, previous, cleared: previous === 255, countdown });
          hud.updateOpponentStaminaPanel();
          rows.push([
            liveMask,
            slot,
            previous,
            countdown,
            hud.opponent?.slot ?? null,
            hud.opponentCountdown,
            shownBy(hud),
          ]);
        }
      }
    }
  }

  return digestOf(rows);
}

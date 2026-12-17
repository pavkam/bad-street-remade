import { showStageCard } from '../../../dist/streets/stage-play.js';
// Drives the status panel through its calls and records, after each, what it shows (its values,
// the Hud's parts) and the digest of its rows of the composed picture. Serves hud-panel-values.json and
// hud-panel-pictures.json; the stage label and the opponent panel serve hud-panel-labels.json and
// hud-panel-opponent.json; the score screens (the high-score entry, the leader's line, a new game's
// start) serve hud-panel-scores.json.
import { createHash } from 'node:crypto';
import { Game } from '../../../dist/game/game.js';
import { UnitKind } from '../../../dist/units/kinds.js';
import { standingOf } from '../../../dist/units/unit-size.js';
import { STAND_IN_ARTWORK, standInNumbers } from '../../adapters/stand-in-artwork.mjs';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import {
  entryScoreOf,
  leaderCharactersOf,
  nameTilesOf,
  ordinalOfTurn,
  recordedSessionOf,
  scoreOf,
  setOpponentPanel,
  setScore,
  setSeconds,
  setStageNumber,
  startGame,
  useMode,
} from '../../adapters/session-probe.mjs';
import { runHighScoreScreen } from '../../adapters/high-score-screen.mjs';
import { colourOf } from '../../../dist/rendering/colour.js';
import { recordedNumber } from '../../adapters/recorded/game-colours.mjs';
import { inCells } from '../../adapters/recorded/text-cells.mjs';

/** The lines of the picture the recorded panel covers. */
const PANEL_LINES = 24;

/** The most segments a stamina gauge shows; a stamina above it shows the last one it held. */
const MOST = 10;

/** What the panel shows now, as plain values. */
export function shownBy(hud) {
  return {
    labelsBuilt: hud.clock.labelled,
    clock: hud.clock.text(),
    clockSeconds: hud.clock.seconds,
    clockDark: hud.clock.dark,
    stageNumber:
      hud.stageNumber === undefined
        ? null
        : { ...hud.stageNumber, player: ordinalOfTurn(hud.stageNumber.player) },
    playerGauge: hud.gauges.player ?? null,
    opponentGauge: hud.gauges.opponentGauge ?? null,
    first: panelShown(hud.panels.first),
    second: panelShown(hud.panels.second),
    leaderName: hud.leader.shown ?? null,
  };
}

/** One player panel's values, in the order the recordings hold them. */
function panelShown({ turnLabel, score, lives }) {
  return { turnLabel, score, lives };
}

export function captureHudPanel() {
  const game = new Game({ artwork: STAND_IN_ARTWORK });
  const { hud, slots, screen } = game;
  const values = [];
  const pictures = {};
  const note = (label, result) => {
    values.push([label, shownBy(hud), result ?? null]);
    screen.compose();
    pictures[label] = createHash('sha256')
      .update(standInNumbers(screen.picture.pixels.subarray(0, PANEL_LINES * screen.picture.width)))
      .digest('hex');
  };

  game.playfield.spawner.clearSlots();
  game.beginScreen();
  // The panel's words are built with the scene; its calls come after.
  game.hud.reset();
  note('backdrop');
  useMode(game, 2);

  for (const ordinal of [1, 2]) {
    game.session.activePlayerOrdinal = ordinal;
    hud.showPlayerTurnLabel();
    note(`turn label ${ordinal}`);

    for (const score of [0, 7, 120, 99999, 999999]) {
      game.session.active.score = score;
      hud.showActivePlayerScore();
      note(`score ${ordinal} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      game.session.active.lives = lives;
      hud.showActivePlayerLives();

      note(`lives ${ordinal} ${lives}`, { lives });
    }
  }

  useMode(game, 1);
  game.session.turn = 'first';
  hud.showPlayerTurnLabel();
  note('turn label single player');
  hud.showHighScoreLeader();
  note('leader');

  for (const seconds of [0, 5, 99, 100, 7, 120, 7]) {
    game.session.secondsRemaining = seconds;
    hud.clock.show();
    note(`clock ${seconds}`);
  }

  hud.clock.resetFlash();
  note('clock ink reset');

  for (const seconds of [30, 9, 9, 9]) {
    game.session.secondsRemaining = seconds;
    hud.clock.show();

    for (let update = 0; update < 14; update++) {
      hud.clock.blinkLowTimeWarning();
      note(`warning ${seconds} update ${update}`, hud.clock.warningCountdown);
    }
  }

  // Three live actors: the player and two fighters to follow.
  for (const [slot, role] of [
    [slots.player.index, UnitKind.Mafioso],
    [1, UnitKind.BasketBaller],
    [2, UnitKind.MafiosoBlade],
  ]) {
    slots.items[slot].role = role;
    slots.items[slot].assetVariant = 0;
  }

  const player = slots.player;
  let held = MOST;

  // A stamina beyond the gauge shows the gauge as it was: the trace offers what the gauge held.
  for (const health of [10, 7, 0, 11, 255, 3]) {
    held = health <= MOST ? health : held;
    player.health = held;
    hud.gauges.showPlayer();
    note(`player stamina ${health}`);
  }

  hud.gauges.clearOpponent();
  note('opponent cleared');
  const opponents = slots.items.filter(
    (entity) => entity.role !== undefined && entity !== slots.player,
  );

  for (const [index, entity] of opponents.slice(0, 2).entries()) {
    hud.gauges.opponent = entity;
    held = MOST;

    for (const health of [10, 6, 0, 12]) {
      held = health <= MOST ? health : held;
      entity.health = held;
      hud.gauges.updateOpponent();
      note(`opponent ${index} stamina ${health}`, hud.gauges.opponent?.index ?? null);
    }
  }

  hud.gauges.opponent = undefined;

  for (let update = 0; update < 3; update++) {
    hud.gauges.updateOpponent();
    note(`opponent search ${update}`, [
      hud.gauges.opponent?.index ?? null,
      hud.gauges.opponentCountdown,
    ]);
  }

  for (const count of [1, 2]) {
    useMode(game, count);
    game.session.secondsRemaining = 45;
    startGame(game, game.session.playerCount);
    note(`start of a ${count}-player game`, [
      game.session.active.lives,
      game.session.alternate.lives,
    ]);
  }

  useMode(game, 0);
  startGame(game, game.session.playerCount);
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

  // The turn is never unassigned in a stage that is shown: a game sets the first player's turn first.
  for (const ordinal of [1, 2]) {
    for (const mode of ['attract', 'players']) {
      for (let number = 0; number < 100; number++) {
        const game = new Game();

        useMode(game, mode === 'attract' ? 0 : 2);
        const { session, screenText } = game;

        session.activePlayerOrdinal = ordinal;
        setStageNumber(session.active, number);
        const drawn = showStageCard(game);

        rows.push([
          ordinal,
          mode,
          number,
          drawn,
          shownBy(game.hud),
          screenText.lines
            .map(inCells)
            .map(({ column, row, text, colour }) => [
              column,
              row,
              text,
              recordedNumber(colourOf(colour)),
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
          const game = new Game();
          const { hud, slots } = game;

          for (let index = 0; index < 5; index++) {
            const actor = slots.items[index];

            actor.role = (liveMask >> index) & 1 ? UnitKind.MafiosoBlade : undefined;
            actor.standing = STANDINGS[index];
            actor.health = 6;
          }

          setOpponentPanel(hud, { slot, previous, cleared: previous === 255, countdown });
          hud.gauges.updateOpponent();
          rows.push([
            liveMask,
            slot,
            previous,
            countdown,
            hud.gauges.opponent?.index ?? null,
            hud.gauges.opponentCountdown,
            shownBy(hud),
          ]);
        }
      }
    }
  }

  return digestOf(rows);
}

/** What the panel shows and what text the screen shows. */
const screenOf = (game) => [
  shownBy(game.hud),
  game.screenText.lines
    .map(inCells)
    .map(({ column, row, text, colour }) => [column, row, text, recordedNumber(colourOf(colour))]),
];

export async function captureHighScoreScreen() {
  const rows = [];

  for (const attract of [false, true]) {
    for (const score of [0, 1, 0x9_820, 0x9_821, 0x12_3456, 0x99_9999]) {
      for (const waitsReturn of [false, true]) {
        const game = new Game();

        useMode(game, attract ? 0 : 1);
        const { session, highScores } = game;
        let fire = 0;
        let waits = 0;

        setScore(session.active, score);
        // Enter ends the name of a score that ranks, and no fire comes; fire leaves the table of one that does not.
        const ranks = session.active.score > highScores.rows.at(-1).score;
        const { outcome } = await runHighScoreScreen(
          game,
          {
            renderFrame: async () => {},
            waitFrames: async () => (++waits === 5 && waitsReturn ? 'to-menu' : 'continue'),
            pollKey: () => undefined,
            readNameKey: () => '\r',
            readFire: () => ++fire === 2 && !ranks,
            yieldInput: async () => {},
          },
          session.active.score,
        );

        rows.push([
          attract,
          score,
          waitsReturn,
          outcome,
          waits,
          scoreOf(session.active),
          rowsWithSpare(highScores).map(entryScoreOf),
          rowsWithSpare(highScores).map((entry) => nameTilesOf(entry.name).join(':')),
          screenOf(game),
        ]);
      }
    }
  }

  return digestOf(rows);
}

export function captureScoreLeader() {
  const rows = [];

  for (const ordinal of [0, 1, 2]) {
    // The score 0x0a_0b0c of the earlier scenario has places above nine: only the corner made one.
    const scores = [0, 5, 0x10, 0x1_234, 0x45_2301, 0x99_9999];

    for (const score of scores) {
      for (const players of [0, 1, 2]) {
        const game = new Game();

        useMode(game, players);
        const { session, hud } = game;

        session.activePlayerOrdinal = ordinal;
        setScore(session.active, score);
        hud.showActivePlayerScore();

        // With two players the second panel is theirs.
        if (players !== 2) {
          hud.showHighScoreLeader();
        }

        rows.push([ordinal, score, players, leaderCharactersOf(hud), shownBy(hud)]);
      }
    }
  }

  return digestOf(rows);
}

export function captureNewGame() {
  const rows = [];

  for (const players of [0, 1, 2]) {
    const game = new Game();

    useMode(game, players);
    const { session, hud } = game;

    setScore(session.active, 0x12_3456);
    setScore(session.alternate, 0x65_4321);
    setSeconds(session, 321);
    startGame(game, players);
    const { lives, alternateLives, ordinal, seconds } = recordedSessionOf(game);

    rows.push([
      players,
      lives,
      alternateLives,
      scoreOf(game.session.active),
      scoreOf(game.session.alternate),
      ordinal,
      seconds,
      shownBy(hud),
    ]);
  }

  return digestOf(rows);
}

// Drives the status panel through its calls and records, after each, what it shows (its values, the Hud's
// parts) and the digest of its rows of the composed picture; and what the panel and the screen's text show
// at a stage's start, for the opponent's panel and on the score screens. Serves the hud-panel-*.json
// fixtures through captureHudFixtures.
import { showStageCard } from '../../../dist/streets/stage-play.js';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { standingOf } from '../../../dist/units/unit-size.js';
import { STAND_IN_DISPLAY, standInNumbers } from '../../adapters/stand-in-artwork.mjs';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import { startGame, useMode } from '../../adapters/session-probe.mjs';
import { runHighScoreScreen } from '../../adapters/high-score-screen.mjs';
import { bringIn, emptyStreet, namesOf, standIn } from '../../adapters/street-units.mjs';

/** The lines of the picture the panel covers. */
const PANEL_LINES = 24;

/** The most segments a stamina gauge shows; a stamina above it shows the last one it held. */
const MOST = 10;

/** What the panel shows now, as plain values. */
export function shownBy(hud) {
  return {
    labelsBuilt: hud.labelsVisible,
    clock: hud.clockText(),
    clockSeconds: hud.clockSeconds,
    clockDark: hud.clockDark,
    stageNumber: hud.stageNumber ?? null,
    playerGauge: hud.playerStamina ?? null,
    opponentGauge: hud.opponentStamina ?? null,
    first: panelShown(hud.panels.first),
    second: panelShown(hud.panels.second),
    leaderName: hud.panels.second.header === 'leader' ? hud.leaderInitials : null,
  };
}

function panelShown({ header, score, lives }) {
  return { turnLabel: header === 'turn', score, lives };
}

/** The screen's text lines as the game holds them. */
const textOf = (game) => JSON.parse(JSON.stringify(game.screenText.lines));

const playersOf = (session) => (session.isDemo ? 0 : session.isTwoPlayerGame ? 2 : 1);

export function captureHudPanel() {
  const game = createGame(STAND_IN_DISPLAY);
  const { hud, units, screen } = game;
  const nameOf = namesOf(units);
  /** The unit the panel follows, by its name in the street, or none. */
  const followed = () => (units.opponent === undefined ? null : nameOf(units.opponent));
  const values = [];
  const pictures = {};
  const note = (label, result) => {
    values.push([label, shownBy(hud), result ?? null]);
    screen.compose();
    pictures[label] = createHash('sha256')
      .update(standInNumbers(screen.picture.pixels.subarray(0, PANEL_LINES * screen.picture.width)))
      .digest('hex');
  };

  emptyStreet(game);
  game.beginScreen();
  // The panel's words are built with the scene; its calls come after.
  game.hud.reset();
  note('backdrop');
  useMode(game, 2);

  for (const turn of ['first', 'second']) {
    game.session.turn = turn;
    hud.showTurn(game.session.turn, game.session.isTwoPlayerGame);
    note(`turn label ${turn}`);

    for (const score of [0, 7, 120, 99999, 999999]) {
      game.session.active.score = score;
      hud.showScore(game.session.turn, game.session.active.score);
      note(`score ${turn} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      game.session.active.lives = lives;
      hud.showLives(game.session.turn, game.session.active.lives);

      note(`lives ${turn} ${lives}`, { lives });
    }
  }

  useMode(game, 1);
  game.session.turn = 'first';
  hud.showTurn(game.session.turn, game.session.isTwoPlayerGame);
  note('turn label single player');
  hud.showLeader(game.highScores.leader);
  note('leader');

  for (const seconds of [0, 5, 99, 100, 7, 120, 7]) {
    game.session.secondsRemaining = seconds;
    hud.showTime(game.session.secondsRemaining);
    note(`clock ${seconds}`);
  }

  hud.resetFlash();
  note('clock ink reset');

  for (const seconds of [30, 9, 9, 9]) {
    game.session.secondsRemaining = seconds;
    hud.showTime(game.session.secondsRemaining);

    for (let update = 0; update < 14; update++) {
      hud.blinkLowTimeWarning();
      note(`warning ${seconds} update ${update}`, hud.warningCountdown);
    }
  }

  // Three in the street: the player and two fighters to follow.
  bringIn(game, 'player');
  const opponents = [bringIn(game, 'basket-baller'), bringIn(game, 'mafioso-from-right')].map(
    ({ state }) => state,
  );
  const { player } = units;
  let held = MOST;

  // A stamina beyond the gauge shows the gauge as it was: the trace offers what the gauge held.
  for (const health of [10, 7, 0, 11, 255, 3]) {
    held = health <= MOST ? health : held;
    player.health = held;
    hud.updateStamina(player.health);
    note(`player stamina ${health}`);
  }

  units.opponent = undefined;
  hud.updateStamina(player.health);
  note('opponent cleared');

  for (const [index, entity] of opponents.entries()) {
    units.opponent = entity;
    held = MOST;

    for (const health of [10, 6, 0, 12]) {
      held = health <= MOST ? health : held;
      entity.health = held;
      hud.updateStamina(units.player.health, units.updateOpponent()?.health);
      note(`opponent ${index} stamina ${health}`, followed());
    }
  }

  units.opponent = undefined;

  // The search finds the fighter that came in last.
  for (let update = 0; update < 3; update++) {
    hud.updateStamina(units.player.health, units.updateOpponent()?.health);
    note(`opponent search ${update}`, [followed(), units.opponentCountdown]);
  }

  for (const count of [1, 2]) {
    useMode(game, count);
    game.session.secondsRemaining = 45;
    startGame(game, playersOf(game.session));
    note(`start of a ${count}-player game`, [
      game.session.active.lives,
      game.session.alternate.lives,
    ]);
  }

  useMode(game, 0);
  startGame(game, playersOf(game.session));
  note('start of the attract demo');

  return { values, pictures };
}

/**
 * Who can be in the street, in the order they come in, and what each holds: the player, a prop, a wide
 * body, a fighter and another prop. The panel follows only fighters.
 */
const CAST = [
  ['player', standingOf('player')],
  ['first prop', standingOf('prop')],
  ['wide body', standingOf('wide')],
  ['fighter', standingOf('tall', 0)],
  ['second prop', standingOf('prop')],
];

const digestOf = (rows) => ({
  rows: rows.length,
  digest: createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
});

/** What the panel and the screen's text show once the stage's start message is prepared, for each player, mode and stage number. */
export function captureStageLabels() {
  const rows = [];

  // The turn is never unassigned in a stage that is shown: a game sets the first player's turn first.
  for (const turn of ['first', 'second']) {
    for (const mode of ['attract', 'players']) {
      for (let number = 0; number < 100; number++) {
        const game = createGame();

        useMode(game, mode === 'attract' ? 0 : 2);
        const { session } = game;

        session.turn = turn;
        session.active.stageNumber = number;
        const drawn = showStageCard(game);

        rows.push([turn, mode, number, drawn, shownBy(game.hud), textOf(game)]);
      }
    }
  }

  return digestOf(rows);
}

/** Which of the cast are in the street: nobody, the player alone, a prop alone, the player with the wide body, the player with a prop, everyone. */
const IN_THE_STREET = [
  [],
  ['player'],
  ['first prop'],
  ['player', 'wide body'],
  ['player', 'second prop'],
  CAST.map(([who]) => who),
];

/**
 * What the opponent's panel shows for each set of units in the street, followed unit (one of the cast,
 * in the street or gone from it), gauge shown and countdown.
 */
export function captureOpponentPanel() {
  const rows = [];

  for (const present of IN_THE_STREET) {
    for (const followed of [null, 'player', 'first prop', 'fighter', 'second prop']) {
      for (const gauge of [undefined, MOST]) {
        for (const countdown of [0, 3]) {
          const game = createGame();
          const { hud, units } = game;
          const records = new Map();

          // Everyone comes in; who is not in the street has left again and keeps its record.
          for (const [who, standing] of CAST) {
            const { state } = standIn(game, standing);

            state.health = 6;
            records.set(who, state);
          }

          for (const [who, state] of records) {
            if (!present.includes(who)) {
              units.leave(state);
            }
          }

          const whoIs = (state) =>
            state === undefined ? null : [...records].find(([, record]) => record === state)[0];

          units.opponent = followed === null ? undefined : records.get(followed);
          hud.opponentStamina = gauge;
          units.opponentCountdown = countdown;
          hud.updateStamina(units.player.health, units.updateOpponent()?.health);
          rows.push([
            present,
            followed,
            gauge ?? null,
            countdown,
            whoIs(units.opponent),
            units.opponentCountdown,
            shownBy(hud),
          ]);
        }
      }
    }
  }

  return digestOf(rows);
}

/** What the panel shows and what text the screen shows. */
const screenOf = (game) => [shownBy(game.hud), textOf(game)];

export async function captureHighScoreScreen() {
  const rows = [];

  for (const attract of [false, true]) {
    for (const score of [0, 1, 9_820, 9_821, 123_456, 999_999]) {
      for (const waitsReturn of [false, true]) {
        const game = createGame();

        useMode(game, attract ? 0 : 1);
        const { session, highScores } = game;
        let fire = 0;
        let waits = 0;

        session.active.score = score;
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
          session.active.score,
          rowsWithSpare(highScores).map(({ score: points, name }) => [points, name]),
          screenOf(game),
        ]);
      }
    }
  }

  return digestOf(rows);
}

export function captureScoreLeader() {
  const rows = [];

  for (const turn of [undefined, 'first', 'second']) {
    const scores = [0, 5, 10, 1_234, 452_301, 999_999];

    for (const score of scores) {
      for (const players of [0, 1, 2]) {
        const game = createGame();

        useMode(game, players);
        const { session, hud } = game;

        session.turn = turn;
        session.active.score = score;
        hud.showScore(game.session.turn, game.session.active.score);

        // With two players the second panel is theirs.
        if (players !== 2) {
          hud.showLeader(game.highScores.leader);
        }

        rows.push([turn ?? null, score, players, hud.leaderInitials, shownBy(hud)]);
      }
    }
  }

  return digestOf(rows);
}

export function captureNewGame() {
  const rows = [];

  for (const players of [0, 1, 2]) {
    const game = createGame();

    useMode(game, players);
    const { session, hud } = game;

    session.active.score = 123_456;
    session.alternate.score = 654_321;
    session.secondsRemaining = 321;
    startGame(game, players);
    const now = game.session;

    rows.push([
      players,
      now.active.lives,
      now.alternate.lives,
      now.active.score,
      now.alternate.score,
      now.turn ?? null,
      now.secondsRemaining,
      shownBy(hud),
    ]);
  }

  return digestOf(rows);
}

/** Every fixture of the panel, by its name. */
export async function captureHudFixtures() {
  const { values, pictures } = captureHudPanel();

  return {
    'hud-panel-values': JSON.parse(JSON.stringify(values)),
    'hud-panel-pictures': pictures,
    'hud-panel-labels': captureStageLabels(),
    'hud-panel-opponent': captureOpponentPanel(),
    'hud-panel-scores': {
      highScoreScreen: await captureHighScoreScreen(),
      scoreLeader: captureScoreLeader(),
      newGame: captureNewGame(),
    },
  };
}

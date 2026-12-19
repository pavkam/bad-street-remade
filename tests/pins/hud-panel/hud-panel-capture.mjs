// Record the visible panel and its pixels for the original hud-panel fixtures.
import { drawnBy, screenLines, watchCards } from '../../adapters/recording-surface.mjs';
import { showStageCard } from '../../../dist/game/stage-play.js';
import { createHash } from 'node:crypto';
import { game as createGame } from '../../../dist/game/game.js';
import { standingOf } from '../../../dist/units/unit-size.js';
import { STAND_IN_DISPLAY, standInNumbers } from '../../adapters/stand-in-artwork.mjs';
import { rowsWithSpare } from '../../adapters/spare-row.mjs';
import { startGame, useMode } from '../../adapters/session-probe.mjs';
import { runHighScoreScreen } from '../../adapters/high-score-screen.mjs';
import { bringIn, emptyStreet, namesOf, standIn } from '../../adapters/street-units.mjs';

/** The lines of the picture the panel covers. */
const PANEL_LINES = 32;

/** The most segments a stamina gauge shows; a stamina above it shows the last one it held. */
const MOST = 10;

const standInNames = new Map(
  [...STAND_IN_DISPLAY.artwork.hud].map(([name, picture]) => [picture, name]),
);

// Read the original fixture's fields from the actual drawing commands. While the clock is
// dark its omitted digits come from the input. Zero lives and an absent row both draw no icons.
function shownBy(hud, hiddenSeconds, clearedSide) {
  const commands = drawnBy(hud);
  const textAt = (x, top) => commands.find((row) => row.x === x && row.top === top)?.text;
  const pieces = (name, top) =>
    commands.filter(
      (row) => row.top === top && (row.picture?.name ?? standInNames.get(row.picture)) === name,
    );
  const gauge = (top) =>
    pieces('stamina-end', top).length
      ? pieces(top === 6 ? 'stamina-filled' : 'stamina-enemy', top).length
      : null;
  const clock = textAt(47.5, 1);
  const digits = clock ?? String(hiddenSeconds).padStart(3);
  const leader = textAt(75, 1);
  const firstStage = textAt(20, 1);
  const secondStage = textAt(92.5, 1);
  const stage = firstStage ?? secondStage;

  function player(side, left) {
    const score = textAt(left + 2.5, 6);
    const lives = pieces('life', 11).filter((icon) => icon.left >= left && icon.left < left + 27.5);

    return {
      turnLabel: textAt(left + 2.5, 1) === (side === 'first' ? '1UP  ST' : '2UP  ST'),
      score: score === undefined ? undefined : Number(score),
      lives: lives.length || (side === clearedSide ? 0 : undefined),
    };
  }

  return {
    labelsBuilt: textAt(45, 1) === 'TIME',
    clock: digits,
    clockSeconds: digits.trim() === '' ? undefined : Number(digits),
    clockDark: clock === undefined,
    stageNumber:
      stage === undefined
        ? null
        : { player: firstStage === undefined ? 'second' : 'first', number: Number(stage) },
    playerGauge: gauge(6),
    opponentGauge: gauge(11),
    first: player('first', 0),
    second: player('second', 72.5),
    leaderName: leader?.startsWith('HI  ') ? leader.slice(4).trimEnd() : null,
  };
}

// The trace exercises the enemy row before starting a session, with the player row hidden.
function showOpponent(game) {
  const opponent = game.playfield.units.updateOpponent();

  game.hud.showStamina(undefined, opponent && game.playfield.units.unitOf(opponent));
}

/** The text as drawn on the screen. */
const textOf = (game) => screenLines(game);

const playersOf = (session) => (session.isDemo ? 0 : session.isTwoPlayerGame ? 2 : 1);

export function captureHudPanel() {
  const game = createGame(STAND_IN_DISPLAY);
  const {
    hud,
    playfield: { units },
    screen,
  } = game;
  const nameOf = namesOf(units);
  /** The unit the panel follows, by its name in the street, or none. */
  const followed = () => (units.opponent === undefined ? null : nameOf(units.opponent));
  const values = [];
  const pictures = {};
  const note = (label, result) => {
    const cleared = result?.lives === 0 ? game.session.turn : undefined;

    values.push([label, shownBy(hud, game.session.secondsRemaining, cleared), result ?? null]);
    game.drawFrame();
    pictures[label] = createHash('sha256')
      .update(standInNumbers(screen.pixels.subarray(0, PANEL_LINES * screen.width)))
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
      hud.showPlayer(game.session.turn, { score: game.session.active.score });
      note(`score ${turn} ${score}`);
    }

    for (const lives of [5, 3, 1, 0, 4]) {
      game.session.active.lives = lives;
      hud.showPlayer(game.session.turn, { lives: game.session.active.lives });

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

  hud.showTime(game.session.secondsRemaining);
  note('clock ink reset');

  for (const seconds of [30, 9, 9, 9]) {
    game.session.secondsRemaining = seconds;

    for (let update = 0; update < 14; update++) {
      hud.showTime(seconds, 'running');
      note(`warning ${seconds} update ${update}`, 0);
    }
  }

  // The old trace recorded the number of frames left in each flash. Measure those runs
  // from the visible transitions, ending on the last fully lit frame.
  for (let i = values.length - 2; values[i][0].startsWith('warning'); i--) {
    const [, current] = values[i];
    const [, next, remaining] = values[i + 1];

    if (
      current.clock === next.clock &&
      current.clockDark === next.clockDark &&
      current.clockSeconds === 9
    ) {
      values[i][2] = remaining + 1;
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
    hud.showStamina(undefined);
    note(`player stamina ${health}`);
  }

  units.opponent = undefined;
  hud.showStamina(undefined);
  note('opponent cleared');

  for (const [index, entity] of opponents.entries()) {
    units.opponent = entity;
    held = MOST;

    for (const health of [10, 6, 0, 12]) {
      held = health <= MOST ? health : held;
      entity.health = held;
      showOpponent(game);
      note(`opponent ${index} stamina ${health}`, followed());
    }
  }

  units.opponent = undefined;

  // The search finds the fighter that came in last.
  for (let update = 0; update < 3; update++) {
    showOpponent(game);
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
        const game = watchCards(createGame());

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
          const {
            hud,
            playfield: { units },
          } = game;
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
          hud.showStamina(
            undefined,
            gauge === undefined ? undefined : { state: { health: gauge } },
          );
          units.opponentCountdown = countdown;
          showOpponent(game);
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
        const game = watchCards(createGame());

        useMode(game, attract ? 0 : 1);
        const { session, highScores } = game;
        let fire = 0;
        let waits = 0;

        session.active.score = score;
        // Enter ends the name of a score that ranks, and no fire comes; fire leaves the table of one that does not.
        const ranks = session.active.score > highScores.rows.at(-1).score;
        const { outcome, table } = await runHighScoreScreen(
          game,
          {
            waitFrame: async () => {},
            wait: async () => (++waits === 5 && waitsReturn ? 'to-menu' : 'continue'),
            pollKey: () => undefined,
            readNameKey: () => '\r',
            readFire: () => ++fire === 2 && !ranks,
            waitMilliseconds: async () => {},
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
          rowsWithSpare(table).map(({ score: points, name }) => [points, name]),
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
        hud.showPlayer(game.session.turn, { score: game.session.active.score });

        // With two players the second panel is theirs.
        if (players !== 2) {
          hud.showLeader(game.highScores.leader);
        }

        const shown = shownBy(hud);

        // A zero score reveals the retained initials without replacing them.
        hud.showLeader({ score: 0, name: '' });
        rows.push([turn ?? null, score, players, shownBy(hud).leaderName, shown]);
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

// Helpers for the small rule tables that still use packed scores and turn numbers.
import { StagePlay } from '../../dist/game/stage-play.js';
import { nextShippedStreetIndex } from '../../dist/streets/shipped-streets.js';
import { packedFromPoints } from './bcd-score.mjs';

export function scoreOf(player) {
  return packedFromPoints(player.score);
}

export function setScore(player, score) {
  player.score = pointsOfPacked(score);
}

/** The points a packed decimal score or award holds (0x123456 is 123,456 points). */
export function pointsOfPacked(packed) {
  return Number(packed.toString(16));
}

export function recordedStreetOf(player) {
  return player.stage === 'not-started' && player.streetIndex >= 0
    ? player.streetIndex
    : player.streetIndex + 1;
}

/**
 * What the stage does after a frame, run on the real stage loop with the screens' work replaced by the
 * calls of `services` ({ pollKey, redrawLives, markTimerTilesDirty, enterHighScore }).
 */
export function stageOutcomeOf(components, services) {
  components.hud.showPlayer = (_, values) => {
    if ('lives' in values) {
      services.redrawLives();
    }
  };

  components.hud.showTime = () => services.markTimerTilesDirty();
  const highScores = {
    show: async () => ((await services.enterHighScore()).returnToMenu ? 'to-menu' : 'continue'),
  };

  // The recordings name the two ways out of a stage differently: by a key, and by the demo's end.
  let demoEnded = false;
  const lobby = {
    finishDemo: async () => {
      demoEnded = true;
    },
  };

  // The game as the stage sees it, with the keys, the demo and the high-score screen of the test.
  const game = Object.create(
    components,
    Object.getOwnPropertyDescriptors({
      pollKey: () => services.pollKey(),
      lobby,
      highScores,
    }),
  );

  return new StagePlay(game, nextShippedStreetIndex).outcomeAfterCheck().then((outcome) => {
    if (outcome !== 'to-menu') {
      return outcome;
    }

    return demoEnded ? 'end-demo' : 'attract';
  });
}

export function playerCountOf(session) {
  return session.isDemo ? 0 : session.isTwoPlayerGame ? 2 : 1;
}

/** A new session for so many players: 0 is the demo. */
function newSession(game, count) {
  return count === 0 ? game.newDemo() : trackProgress(game.newGame(count));
}

/** Starts a game of so many players, or the demo (0), as the menu's choice does. */
export function startGame(game, count) {
  game.startSession(newSession(game, count));
}

/** Puts both players before their first stage of this street, which is also their stage number. */
export function startOnStreet(session, number) {
  for (const player of session.players) {
    Object.assign(player, { streetIndex: number - 1, stageNumber: number, stage: 'not-started' });
  }
}

/**
 * Gives the game a session of so many players (0 is the demo) in the middle of things: it takes over the
 * players, the turn and the clock as they stand, which no game does. A test that sets a state up by hand
 * uses it.
 */
export function useMode(game, count) {
  const previous = game.session;

  if (playerCountOf(previous) === count) {
    return;
  }

  const session = newSession(game, count);

  for (const [index, player] of session.players.entries()) {
    const source = previous.players[index];

    copyPlayer(player, source);
    passedRecords.set(player, passedRecords.get(source) ?? false);
    passedDigits.set(player, passedDigits.get(source));
  }

  session.turn = previous.turn;
  session.secondsRemaining = previous.secondsRemaining;
  session.millisecondsToNextSecond = previous.millisecondsToNextSecond;
  game.session = session;
}

// Whose turn it is as the recordings number it: 0 nobody, 1 and 2 the players. The game names them.
const TURNS = [undefined, 'first', 'second'];

export const turnOfOrdinal = (ordinal) => TURNS[ordinal];
export const ordinalOfTurn = (turn) => TURNS.indexOf(turn);

// Preserve the destination's methods, which operate on that particular player's state.
export function copyPlayer(destination, source) {
  for (const [key, value] of Object.entries(source)) {
    if (typeof value !== 'function') {
      destination[key] = value;
    }
  }
}

// The player records used to hold the stage "progress" as a byte: 0 before any stage was passed,
// else the ASCII digit after the passed stage's ones digit (49 + digit), one in each record.
// The game keeps whether a player earns the time bonus (Player.earnsTimeBonus); this adapter plays the
// two recorded records, following its three writers: a stage passed (the ones digit of the stage
// number just completed, in the active record), a hand-over (the incoming record's value is copied to
// both) and a test setting it. A new session starts with neither. After each writer the active player's value is the
// active record's, so a pin that sets an unreachable pair (the incoming record passed) still sees the
// two-record results; for the states a game can reach, tests/passed-stage.test.mjs shows the two agree.
const passedDigits = new WeakMap();
const passedRecords = new WeakMap();

function trackProgress(session) {
  const { moveOnTo, passTurn } = session;

  session.moveOnTo = (streetIndex) => {
    const player = session.active;
    const digit = player.stageNumber % 10;

    moveOnTo(streetIndex);
    passedRecords.set(player, true);
    passedDigits.set(player, digit);
  };

  session.passTurn = () => {
    const passed = passedRecords.get(session.alternate) ?? false;
    const digit = passedDigits.get(session.alternate);

    if (!passTurn()) {
      return false;
    }

    for (const record of session.players) {
      passedRecords.set(record, passed);
      passedDigits.set(record, digit);
    }

    session.active.earnsTimeBonus = passed;

    return true;
  };

  return session;
}

export function progressOf(player) {
  return (passedRecords.get(player) ?? false) ? 49 + (passedDigits.get(player) ?? 0) : 0;
}

/** Sets the recorded progress byte: 0 for no stage passed, else 49 + the passed stage's ones digit. */
export function setProgress(player, progress) {
  passedRecords.set(player, progress !== 0);
  passedDigits.set(player, progress - 49);
  player.earnsTimeBonus = progress !== 0;
}

// High-score initials were font tile numbers; blanks are 0.
export function nameTilesOf(name) {
  return Array.from(
    name,
    (character) => ({ ' ': 0, '?': 16 })[character] ?? character.charCodeAt(0) - 47,
  );
}

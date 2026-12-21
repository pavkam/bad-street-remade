// Helpers for the small rule tables that still use packed scores.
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

/** A new session for so many players: 0 is the demo, 1 a game. */
function newSession(game, count) {
  return count === 0 ? game.newDemo() : game.newGame();
}

/** Starts a game (1) or the demo (0), as the menu's choice does. */
export function startGame(game, count) {
  game.startSession(newSession(game, count));
}

/** Puts the player before their first stage of this street, which is also their stage number. */
export function startOnStreet(session, number) {
  Object.assign(session.active, {
    streetIndex: number - 1,
    stageNumber: number,
    stage: 'not-started',
  });
}

/**
 * Gives the game a demo (0) or a game (1) in the middle of things: it takes over the player and the
 * clock as they stand, which no game does. A test that sets a state up by hand uses it.
 */
export function useMode(game, count) {
  const previous = game.session;

  if (previous.isDemo === (count === 0)) {
    return;
  }

  const session = newSession(game, count);

  // Preserve the destination's methods, which operate on its own state.
  for (const [key, value] of Object.entries(previous.active)) {
    if (typeof value !== 'function') {
      session.active[key] = value;
    }
  }

  session.secondsRemaining = previous.secondsRemaining;
  session.millisecondsToNextSecond = previous.millisecondsToNextSecond;
  game.session = session;
}

// High-score initials were font tile numbers; blanks are 0.
export function nameTilesOf(name) {
  return Array.from(
    name,
    (character) => ({ ' ': 0, '?': 16 })[character] ?? character.charCodeAt(0) - 47,
  );
}

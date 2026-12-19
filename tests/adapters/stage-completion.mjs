// The stage completion as the tapes record it: one byte whose high bit meant "the street is not
// finished" (250 while played, 25 down to 0 while the clear delay counts, 255 once it ran out; 0 and up
// once the street is left won, and 0 before a game's first street, which a recorded game starts by
// advancing from the street before it). The engine names these states; recorded games, pins and tapes
// keep the byte, so they go through these functions.
import { STEP_MS } from '../../dist/timing.js';

const HELD_BYTE = 250;
const FINISHED_BYTE = 255;
const FIRST_HELD_BYTE = 128;
const BYTE_MASK = 255;

/** The player fields a recorded byte stands for (any held value, which the game never tells apart, is held). */
export function completionOfByte(byte) {
  if (byte < FIRST_HELD_BYTE) {
    return { stage: 'clearing', clearMillisecondsLeft: byte * STEP_MS };
  }

  return { stage: byte === FINISHED_BYTE ? 'finished' : 'held', clearMillisecondsLeft: 0 };
}

/** The byte a player's stage is recorded as (a held street is the 250 every street starts from). */
export function byteOfCompletion(player) {
  switch (player.stage) {
    case 'not-started':
    case 'cleared':
      return 0;
    case 'clearing':
      return Math.round(player.clearMillisecondsLeft / STEP_MS);
    case 'finished':
      return FINISHED_BYTE;
    default:
      return HELD_BYTE;
  }
}

/**
 * Set the active player's completion from a recorded byte and follow what leaving the stage does to it.
 * Leaving a held street added one to the recorded byte, a number the game never reads; the engine does
 * not keep it, so the tracker counts the departures (each player's `leaveStage` calls) and adds them to the start byte.
 * `byte()` reads the player who is active now: a lost life hands the turn over, and the other player's
 * record is read as it stands.
 */
export function trackCompletion(session, startByte) {
  const player = session.active;
  let departures = 0;
  // The byte a won street was left with: it gets one added too.
  let leftWith = 0;
  // After a hand-over the one is added to the player coming in, won street or not.
  const { passTurn } = session;
  let incomingByte;

  session.passTurn = function (...args) {
    const switched = passTurn.apply(this, args);

    if (switched && session.active.stage !== 'held') {
      incomingByte = (byteOfCompletion(session.active) + 1) & BYTE_MASK;
    }

    return switched;
  };

  Object.assign(player, completionOfByte(startByte));

  for (const each of session.players) {
    const { leaveStage } = each;

    each.leaveStage = function (...args) {
      departures++;

      if (each === player) {
        leftWith = (byteOfCompletion(player) + 1) & BYTE_MASK;
      }

      return leaveStage.apply(this, args);
    };
  }

  return {
    byte() {
      const current = session.active;

      if (current === player && current.stage === 'held') {
        return (startByte + departures) & BYTE_MASK;
      }

      if (current !== player && incomingByte !== undefined) {
        return incomingByte;
      }

      return current === player && current.stage === 'cleared'
        ? leftWith
        : byteOfCompletion(current);
    },
  };
}

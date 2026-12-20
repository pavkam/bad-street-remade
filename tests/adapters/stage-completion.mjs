// Translate the completion byte used in the session rule tables.
import { STEP_MS } from '../../dist/timing.js';

const HELD_BYTE = 250;
const FINISHED_BYTE = 255;
const FIRST_HELD_BYTE = 128;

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

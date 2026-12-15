// The stage completion as the original recorded it: one byte whose high bit meant "the street is not
// finished" (250 while played, 25 down to 0 while the clear delay counts, 255 once it ran out). The
// engine keeps the states held, clearing with a remaining count and finished; recorded games, pins and
// tapes keep the byte, so they go through these functions.
const HELD_BYTE = 250;
const FINISHED_BYTE = 255;
const FIRST_HELD_BYTE = 128;
const BYTE_MASK = 255;

/** The state a recorded byte stands for (any held value, which the game never tells apart, is held). */
export function completionOfByte(byte) {
  if (byte < FIRST_HELD_BYTE) {
    return { kind: 'clearing', remaining: byte };
  }

  return byte === FINISHED_BYTE ? { kind: 'finished' } : { kind: 'held' };
}

/** The byte a state is recorded as (a held street is the 250 every street starts from). */
export function byteOfCompletion(completion) {
  switch (completion.kind) {
    case 'clearing':
      return completion.remaining;
    case 'finished':
      return FINISHED_BYTE;
    default:
      return HELD_BYTE;
  }
}

/**
 * Set the active player's completion from a recorded byte and follow what leaving the stage does to it.
 * Leaving a held street added one to the original's byte, a number the game never reads; the engine does
 * not keep it, so the tracker counts the departures (`leaveStage` calls) and adds them to the start byte.
 * `byte()` reads the player who is active now: a lost life hands the turn over, and the other player's
 * record is read as it stands.
 */
export function trackCompletion(session, startByte) {
  const player = session.active;
  const leaveStage = session.leaveStage;
  let departures = 0;

  player.completion = completionOfByte(startByte);
  session.leaveStage = function (...args) {
    departures++;

    return leaveStage.apply(this, args);
  };

  return {
    byte() {
      const current = session.active;

      return current === player && current.completion.kind === 'held'
        ? (startByte + departures) & BYTE_MASK
        : byteOfCompletion(current.completion);
    },
  };
}

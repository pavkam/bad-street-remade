// Games of two players played from the menu to the end, on the original (tools/reference/observations/
// two-players.mjs) and on the game (tests/replays/two-players.mjs). Both seed the lives and the scores at
// stage frame 1, kill the player to move at every stage frame, and clear the first street of the turn
// of `clears` (a player's number) at the fifth stage frame of that turn, so the record is the cards,
// the change of player at each lost life, the clear of one player's street while the other is waiting,
// and the end of the game.
// id; lives and points: of player one and player two; clears: 1, 2 or null.
export const twoPlayerCases = [
  { id: 'alternate', lives: [2, 2], points: [1000, 2000], clears: null },
  { id: 'two-clears', lives: [2, 2], points: [1000, 2000], clears: 2 },
  { id: 'one-clears', lives: [2, 2], points: [1000, 2000], clears: 1 },
  { id: 'one-out-first', lives: [1, 3], points: [1000, 2000], clears: null },
];

/** The stage frame of a turn at which the street is cleared. */
export const CLEAR_TURN_FRAME = 5;
const SECOND_STREET_DIGIT = 50;

/**
 * What the two sides do at each stage frame. `turn` is where the game stands: the player to move (1 or 2),
 * the stage frames that player has had in this turn, and the displayed digit of the street. Returns
 * 'seed' (clear the street now), 'kill' or 'wait'. Created once for each run: it remembers the clear.
 */
export function twoPlayerRule(spec) {
  let cleared = false;

  return ({ player, turnFrames, digit }) => {
    if (spec.clears === player && !cleared) {
      if (turnFrames === CLEAR_TURN_FRAME) {
        cleared = true;

        return 'seed';
      }

      return 'wait';
    }

    if (spec.clears === player && digit < SECOND_STREET_DIGIT) {
      return 'wait';
    }

    return 'kill';
  };
}

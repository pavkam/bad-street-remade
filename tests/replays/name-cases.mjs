// Games that end with a score that asks for a name. Each case is played on the original (recorded by
// tools/reference/observations/name-entry.mjs) and on the game (tests/replays/name-entry.mjs): the
// same menu key, the same seed at stage frame 5 (the last life, a score, the player's death), and
// the same key at each poll of the name entry. A seed is what the tag's own scene 'high-score-name'
// seeds (tools/verify_scenes.py there), so the original itself plays the whole way from the last
// life to the typed name and back to the menu.

/** [scan code, ASCII] of the keys a case types. */
export const NAME_KEYS = {
  A: [0x1e, 65],
  B: [0x30, 66],
  C: [0x2e, 67],
  D: [0x20, 68],
  /** A lowercase letter and a punctuation mark: keys the name entry does not take. */
  a: [0x1e, 97],
  star: [0x09, 42],
  Backspace: [0x0e, 8],
  Enter: [0x1c, 13],
};

/**
 * id; points: the score of the player who dies (the table's rows are 9820 down to 1730, so 1731 and
 * more ask for a name, 999999 takes the first row and 2000 the last); players: one or two (with two,
 * the first player has no score and dies first, the second dies at the second player's own
 * turn); keys: the key of each poll of the name entry, in order, null for a poll without one. The
 * entry ends with the last key; a case without keys waits for the timeout.
 */
export const nameCases = [
  { id: 'typed', points: 999999, players: 1, keys: ['A', 'B', 'C', 'Enter'] },
  {
    id: 'correction',
    points: 999999,
    players: 1,
    keys: ['A', 'B', 'C', 'Backspace', 'D', 'Enter'],
  },
  { id: 'refused', points: 999999, players: 1, keys: ['A', 'a', 'star', 'B', 'Enter'] },
  { id: 'immediate', points: 999999, players: 1, keys: ['Enter'] },
  { id: 'timeout', points: 999999, players: 1, keys: [] },
  { id: 'second-player', points: 999999, players: 2, keys: ['A', 'B', 'C', 'Enter'] },
  { id: 'last-rank', points: 2025, players: 1, keys: ['A', 'B', 'C', 'Enter'] },
];

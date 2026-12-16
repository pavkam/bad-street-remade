// Games of one player that end with one life and a score, with keys pressed on a schedule: after the
// render with the given number (counted from stage frame 5), the named key is pressed and released
// `hold` renders later. Played on the original (tools/reference/observations/game-over.mjs) and on the
// game (tests/replays/game-over.mjs). The player is killed at stage frame 5; a name entry (a score above
// the table's last row, 1,730) takes Enter at its first poll.
// id; points; schedule: [{ render, key, hold }].
export const gameOverCases = [
  { id: 'unranked', points: 1000, schedule: [] },
  { id: 'unranked-key', points: 1000, schedule: [{ render: 80, key: 'A', hold: 2 }] },
  { id: 'unranked-fire', points: 1000, schedule: [{ render: 80, key: 'Enter', hold: 6 }] },
  { id: 'ranked-key', points: 5000, schedule: [{ render: 50, key: 'A', hold: 2 }] },
];

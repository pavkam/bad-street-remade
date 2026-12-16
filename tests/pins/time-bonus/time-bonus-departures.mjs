// The time-bonus cases whose result changed on purpose (task #734, approved by Alex on 2026-12-16).
// The original handed the tens addition the tile index of the cell left of player two's lives bar
// (109), which added 7,300 points and left a stray glyph in the score; the game now adds 5,000 for
// both players, what player one gets in the original. The recorded values stay in
// time-bonus-cases.mjs; this table says what the game gives instead.
export const APPROVED = '2026-12-16';

/** Player, lives and score before, seconds left, the original's final score, the game's. */
export const departures = [
  { player: 2, lives: 2, score: 49_999, seconds: 1, dos: 57_304, now: 55_004, finalLives: 5 },
  { player: 2, lives: 4, score: 99_999, seconds: 1, dos: 107_304, now: 105_004, finalLives: 5 },
  { player: 2, lives: 0, score: 100_000, seconds: 0, dos: 114_600, now: 110_000, finalLives: 4 },
];

/** The case as the game now answers it: the recorded values, except for an approved departure. */
export function afterDeparture(bonus) {
  const departure = departures.find(
    (candidate) =>
      candidate.player === bonus.player &&
      candidate.lives === bonus.lives &&
      candidate.score === bonus.score &&
      candidate.seconds === bonus.seconds,
  );

  return departure === undefined ? bonus : { ...bonus, finalScore: departure.now };
}

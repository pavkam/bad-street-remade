// Games that clear their first street at stage frame 5 with a given score, clock and lives, and are then
// killed once the next street's card is up, so that what is recorded is the clear, the count of the
// remaining time into the score (and the life it may give) and the next card. Each case is played on the
// original (tools/reference/observations/stage-count.mjs) and on the game (tests/replays/stage-count.mjs).
// id; points: the score; seconds: the stage clock; lives: the active player's lives.
export const stageCountCases = [
  { id: 'plain', points: 1000, seconds: 12, lives: 3 },
  { id: 'no-time', points: 1000, seconds: 0, lives: 3 },
  { id: 'life-at-50000', points: 49950, seconds: 20, lives: 3 },
  { id: 'life-at-100000', points: 99950, seconds: 20, lives: 3 },
  { id: 'full-lives', points: 49950, seconds: 20, lives: 5 },
];

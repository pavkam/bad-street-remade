// Final scores and life counts were independently traced from the executable's
// time-bonus loop. Redrawing the left and right lives bars affects the next
// score addition differently, even when both players started with the same score.
export const bonusCases = [
  { player: 1, lives: 2, score: 49_999, seconds: 1, finalScore: 55_004, finalLives: 5 },
  { player: 2, lives: 2, score: 49_999, seconds: 1, finalScore: 57_304, finalLives: 5 },
  { player: 2, lives: 4, score: 99_999, seconds: 1, finalScore: 107_304, finalLives: 5 },
  { player: 1, lives: 5, score: 49_999, seconds: 1, finalScore: 50_009, finalLives: 5 },
  { player: 2, lives: 5, score: 99_999, seconds: 1, finalScore: 100_009, finalLives: 5 },
  { player: 1, lives: 3, score: 49_990, seconds: 10, finalScore: 50_040, finalLives: 5 },
  { player: 2, lives: 4, score: 99_900, seconds: 100, finalScore: 100_400, finalLives: 5 },
  { player: 1, lives: 1, score: 49_995, seconds: 1, finalScore: 60_005, finalLives: 5 },
  { player: 1, lives: 1, score: 1_234, seconds: 123, finalScore: 2_464, finalLives: 1 },
  { player: 2, lives: 0, score: 100_000, seconds: 0, finalScore: 114_600, finalLives: 4 },
];

export function packedScore(points) {
  return [...Buffer.from(String(points).padStart(6, '0'), 'hex')].reverse();
}

export function timeDigits(seconds) {
  return String(seconds).padStart(3, '0').split('').map(Number);
}

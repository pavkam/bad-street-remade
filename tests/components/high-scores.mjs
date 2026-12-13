/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/session/high-scores.js';
export const drawHighScoreTable = (game, ...args) => game.highScores.drawHighScoreTable(...args);
export const blinkHighScoreNameEntry = (game, ...args) =>
  game.highScores.blinkHighScoreNameEntry(...args);
export const collectHighScoreName = (game, ...args) =>
  game.highScores.collectHighScoreName(...args);
export const insertHighScoreAndRequestName = (game, ...args) =>
  game.highScores.insertHighScoreAndRequestName(...args);

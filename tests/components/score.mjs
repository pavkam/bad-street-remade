/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/session/score.js';
export const addPackedBcdScore = (game, ...args) => game.score.addPackedBcdScore(...args);

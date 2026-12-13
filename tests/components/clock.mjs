/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/clock.js';
export const paceGameFrame = (game, ...args) => game.timing.paceGameFrame(...args);

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/input/controls.js';
export const readActiveControls = (game, ...args) => game.input.readActiveControls(...args);
export const readFireHistory = (game, ...args) => game.input.readFireHistory(...args);

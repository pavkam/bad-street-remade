/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/input/keyboard.js';
export const keyboardInterruptHandler = (game, ...args) =>
  game.keyboard.keyboardInterruptHandler(...args);
export const pollKeysAndHotkeys = (game, ...args) => game.keyboard.pollKeysAndHotkeys(...args);

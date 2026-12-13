/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../.analysis/test-data-codecs/actors-callback-bindings-reference.js';
export const createActionCallbacks = (game, ...args) =>
  game.callbackBindings.createActionCallbacks(...args);

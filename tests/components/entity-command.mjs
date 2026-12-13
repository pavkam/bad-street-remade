/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../.analysis/test-data-codecs/actors-commands-reference.js';
export const selectEntityInputCommand = (game, ...args) =>
  game.commands.selectEntityInputCommand(...args);
export const updateEntityRequestedActions = (game, ...args) =>
  game.commands.updateEntityRequestedActions(...args);
export const requestEntityStaminaOrTimeoutAction = (game, ...args) =>
  game.commands.requestEntityStaminaOrTimeoutAction(...args);
export const selectEntityActionForCommand = (game, ...args) =>
  game.commands.selectEntityActionForCommand(...args);
export const refreshEntityCommandAndFacing = (game, ...args) =>
  game.commands.refreshEntityCommandAndFacing(...args);
export const initializeEntityActionScript = (game, ...args) =>
  game.commands.initializeEntityActionScript(...args);

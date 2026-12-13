/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/session/players.js';
export const switchPlayerState = (game, ...args) => game.session.switchPlayerState(...args);
export const initializeEntityHeightLanes = (game, ...args) =>
  game.session.initializeEntityHeightLanes(...args);
export const advanceStageState = (game, ...args) => game.session.advanceStageState(...args);
export const initializeStageSpawnStream = (game, ...args) =>
  game.session.initializeStageSpawnStream(...args);
export const tickStageTimeOrDrainStamina = (game, ...args) =>
  game.session.tickStageTimeOrDrainStamina(...args);
export const initializeStageTimerDigits = (game, ...args) =>
  game.session.initializeStageTimerDigits(...args);
export const handlePlayerDeathOrStageCompletion = (game, ...args) =>
  game.session.handlePlayerDeathOrStageCompletion(...args);
export const countNonplayers = (game, ...args) => game.session.countNonplayers(...args);

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/world/stage.js';
export const interpretStageSpawnBytecode = (game, ...args) =>
  game.stage.interpretStageSpawnBytecode(...args);

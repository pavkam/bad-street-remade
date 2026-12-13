/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/entities/pool.js';
export const findFreeEntitySlot = (game, ...args) => game.entities.findFreeEntitySlot(...args);
export const findFreeAuxiliarySlotDescending = (game, ...args) =>
  game.entities.findFreeAuxiliarySlotDescending(...args);
export const advanceEntityTimeouts = (game, ...args) =>
  game.entities.advanceEntityTimeouts(...args);
export const countActiveNonplayerEntities = (game, ...args) =>
  game.entities.countActiveNonplayerEntities(...args);
export const countActiveEntitiesAndKindMatches = (game, ...args) =>
  game.entities.countActiveEntitiesAndKindMatches(...args);
export const checkSpawnCapacityAndFindSlot = (game, ...args) =>
  game.entities.checkSpawnCapacityAndFindSlot(...args);
export const classifyDirectionConflict = (game, ...args) =>
  game.entities.classifyDirectionConflict(...args);

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../.analysis/test-data-codecs/actors-action-frames-reference.js';
export const createEntityActionServices = (game, ...args) =>
  game.actionFrames.createEntityActionServices(...args);
export const beginRequestedEntityAction = (game, ...args) =>
  game.actionFrames.beginRequestedEntityAction(...args);
export const applyEntityScriptCallback = (game, ...args) =>
  game.actionFrames.applyEntityScriptCallback(...args);
export const updateEntityActionFrame = (game, ...args) =>
  game.actionFrames.updateEntityActionFrame(...args);
export const advanceEntityActionFrames = (game, ...args) =>
  game.actionFrames.advanceEntityActionFrames(...args);

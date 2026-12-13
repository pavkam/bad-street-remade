/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/scene/frame.js';
export const resetDirtyRectangleToEmpty = (game, ...args) =>
  game.scene.resetDirtyRectangleToEmpty(...args);
export const includeCurrentRectangleInBounds = (game, ...args) =>
  game.scene.includeCurrentRectangleInBounds(...args);
export const collectChangedEntityRectangles = (game, ...args) =>
  game.scene.collectChangedEntityRectangles(...args);
export const shakeSceneAndPlayNoise = (game, ...args) => game.scene.shakeSceneAndPlayNoise(...args);
export const renderEntitySceneAndPaceFrame = (game, ...args) =>
  game.scene.renderEntitySceneAndPaceFrame(...args);

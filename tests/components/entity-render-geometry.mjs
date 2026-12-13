/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/entities/render-geometry.js';
export const deriveEntityAndBackgroundRenderGeometry = (game, ...args) =>
  game.renderGeometry.deriveEntityAndBackgroundRenderGeometry(...args);
export const prepareSceneRendererFlagsAndDerivedPositions = (game, ...args) =>
  game.renderGeometry.prepareSceneRendererFlagsAndDerivedPositions(...args);
export const restoreSceneRendererConfiguration = (game, ...args) =>
  game.renderGeometry.restoreSceneRendererConfiguration(...args);

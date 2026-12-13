/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/scene/bands.js';
export const resetSceneRendererState = (game, ...args) =>
  game.bands.resetSceneRendererState(...args);

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/scene/renderer.js';
export const setCurrentRectangle = (game, ...args) => game.renderer.setCurrentRectangle(...args);
export const prepareAndRenderTileRectangle = (game, ...args) =>
  game.renderer.prepareAndRenderTileRectangle(...args);
export const renderAndFlushEnabledRectangle = (game, ...args) =>
  game.renderer.renderAndFlushEnabledRectangle(...args);
export const flushCurrentRectangle = (game, ...args) =>
  game.renderer.flushCurrentRectangle(...args);
export const flushNonemptyRectangleWithinScreenWidth = (game, ...args) =>
  game.renderer.flushNonemptyRectangleWithinScreenWidth(...args);
export const flushAccumulatedSceneRectangle = (game, ...args) =>
  game.renderer.flushAccumulatedSceneRectangle(...args);
export const composeEntitySpritesInCurrentRectangle = (game, ...args) =>
  game.renderer.composeEntitySpritesInCurrentRectangle(...args);
export const renderClippedEntityBackgroundRectangle = (game, ...args) =>
  game.renderer.renderClippedEntityBackgroundRectangle(...args);
export const alignRendererRegionsAndCollectDirtyBits = (game, ...args) =>
  game.renderer.alignRendererRegionsAndCollectDirtyBits(...args);
export const scrollVideoWorkBufferRowAddresses = (game, ...args) =>
  game.renderer.scrollVideoWorkBufferRowAddresses(...args);
export const collectDirtyRendererRegionBounds = (game, ...args) =>
  game.renderer.collectDirtyRendererRegionBounds(...args);
export const initializeAndCollectRegionBounds = (game, ...args) =>
  game.renderer.initializeAndCollectRegionBounds(...args);
export const renderUnionOfRegionBounds = (game, ...args) =>
  game.renderer.renderUnionOfRegionBounds(...args);
export const copyVideoRectangle = (game, ...args) => game.renderer.copyVideoRectangle(...args);

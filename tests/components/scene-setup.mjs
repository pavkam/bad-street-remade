/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/scene/setup.js';
export const loadStageActionLookup = (game, ...args) => game.scenes.loadStageActionLookup(...args);
export const resetAuxiliaryPoolsAndStageLookup = (game, ...args) =>
  game.scenes.resetAuxiliaryPoolsAndStageLookup(...args);
export const invalidateFirstSceneTileRow = (game, ...args) =>
  game.scenes.invalidateFirstSceneTileRow(...args);
export const resetSceneTileOverlayAttributes = (game, ...args) =>
  game.scenes.resetSceneTileOverlayAttributes(...args);
export const clearSceneTileViewport = (game, ...args) =>
  game.scenes.clearSceneTileViewport(...args);
export const resetViewportAndSceneTiles = (game, ...args) =>
  game.scenes.resetViewportAndSceneTiles(...args);
export const resetViewportRenderFlags = (game, ...args) =>
  game.scenes.resetViewportRenderFlags(...args);
export const loadSceneResourceAndResetViewport = (game, ...args) =>
  game.scenes.loadSceneResourceAndResetViewport(...args);
export const buildHudTileTemplate = (game, ...args) => game.scenes.buildHudTileTemplate(...args);
export const initializeSceneResourceAndHudTemplate = (game, ...args) =>
  game.scenes.initializeSceneResourceAndHudTemplate(...args);
export const prepareStageBackdrop = (game, ...args) => game.scenes.prepareStageBackdrop(...args);
export const updateStageNumberPanels = (game, ...args) =>
  game.scenes.updateStageNumberPanels(...args);
export const prepareStageStartMessage = (game, ...args) =>
  game.scenes.prepareStageStartMessage(...args);
export const prepareTitleTilePlanes = (game, ...args) =>
  game.scenes.prepareTitleTilePlanes(...args);

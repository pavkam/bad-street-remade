/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/world/background.js';
export const resetBackgroundColumnSlots = (game, ...args) =>
  game.background.resetBackgroundColumnSlots(...args);
export const initializeBackgroundColumnStream = (game, ...args) =>
  game.background.initializeBackgroundColumnStream(...args);
export const setBackgroundProcessingMode = (game, ...args) =>
  game.background.setBackgroundProcessingMode(...args);
export const randomizeRendererResponsePhases = (game, ...args) =>
  game.background.randomizeRendererResponsePhases(...args);
export const advanceRendererResponsePhase = (game, ...args) =>
  game.background.advanceRendererResponsePhase(...args);
export const advanceBackgroundTileColumns = (game, ...args) =>
  game.background.advanceBackgroundTileColumns(...args);
export const paintBackgroundOverlayColumns = (game, ...args) =>
  game.background.paintBackgroundOverlayColumns(...args);
export const shiftTileViewportLeft = (game, ...args) =>
  game.background.shiftTileViewportLeft(...args);
export const clearViewportRightColumn = (game, ...args) =>
  game.background.clearViewportRightColumn(...args);
export const updateScrollRequestFromPlayerX = (game, ...args) =>
  game.background.updateScrollRequestFromPlayerX(...args);
export const advanceSceneScrollAndTileCache = (game, ...args) =>
  game.background.advanceSceneScrollAndTileCache(...args);
export const readBackgroundColumnDescriptorOperand = (game, ...args) =>
  game.background.readBackgroundColumnDescriptorOperand(...args);
export const initializeBackgroundColumnSlot = (game, ...args) =>
  game.background.initializeBackgroundColumnSlot(...args);
export const interpretBackgroundColumnStream = (game, ...args) =>
  game.background.interpretBackgroundColumnStream(...args);

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/raster/cga.js';
export const initializeCgaVideoWorkBuffers = (game, ...args) =>
  game.cga.initializeCgaVideoWorkBuffers(...args);
export const expandFourColorTile = (game, ...args) => game.cga.expandFourColorTile(...args);
export const expandTwoColorTile = (game, ...args) => game.cga.expandTwoColorTile(...args);
export const renderCgaRectangleIntoWorkBuffer = (game, ...args) =>
  game.cga.renderCgaRectangleIntoWorkBuffer(...args);
export const copyCgaRectangleToVideo = (game, ...args) => game.cga.copyCgaRectangleToVideo(...args);

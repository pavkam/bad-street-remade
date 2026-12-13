/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/rendering/raster/ega.js';
export const initializeEgaVideoWorkBuffers = (game, ...args) =>
  game.ega.initializeEgaVideoWorkBuffers(...args);
export const renderEgaRectangleIntoWorkBuffer = (game, ...args) =>
  game.ega.renderEgaRectangleIntoWorkBuffer(...args);
export const copyEgaRectangleToVideo = (game, ...args) => game.ega.copyEgaRectangleToVideo(...args);
export const drawEgaSpans = (game, ...args) => game.ega.drawEgaSpans(...args);
export const scrollEgaWorkBufferRowAddresses = (game, ...args) =>
  game.ega.scrollEgaWorkBufferRowAddresses(...args);

/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/entities/geometry.js';
export const measureNearAnchor = (game, ...args) => game.geometry.measureNearAnchor(...args);
export const measureFarAnchor = (game, ...args) => game.geometry.measureFarAnchor(...args);
export const overlapsEntityInteractionHorizontally = (game, ...args) =>
  game.geometry.overlapsEntityInteractionHorizontally(...args);
export const overlapsEntityInteractionVertically = (game, ...args) =>
  game.geometry.overlapsEntityInteractionVertically(...args);
export const candidateAcceptsInteractionAction = (game, ...args) =>
  game.geometry.candidateAcceptsInteractionAction(...args);
export const findEntityForDescriptor = (game, ...args) =>
  game.geometry.findEntityForDescriptor(...args);
export const updateEntityFrameFromHeight = (game, ...args) =>
  game.geometry.updateEntityFrameFromHeight(...args);
export const applyEntityVerticalDisplacement = (game, ...args) =>
  game.geometry.applyEntityVerticalDisplacement(...args);

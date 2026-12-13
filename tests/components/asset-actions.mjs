/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/entities/asset-actions.js';
export const configureEntityAssetAndActions = (game, ...args) =>
  game.assetActions.configureEntityAssetAndActions(...args);

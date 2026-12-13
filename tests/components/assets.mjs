/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/entities/assets.js';
export const findEntityUsingAssetVariantOrGroup = (game, ...args) =>
  game.entityAssets.findEntityUsingAssetVariantOrGroup(...args);
export const assignAssetVariantStorageOwner = (game, ...args) =>
  game.entityAssets.assignAssetVariantStorageOwner(...args);
export const releaseEntityAssetStorage = (game, ...args) =>
  game.entityAssets.releaseEntityAssetStorage(...args);
export const replaceEntityAssetVariant = (game, ...args) =>
  game.entityAssets.replaceEntityAssetVariant(...args);
export const removeConflictingRoleThirteenEntity = (game, ...args) =>
  game.entityAssets.removeConflictingRoleThirteenEntity(...args);
export const selectAvailableAssetVariant = (game, ...args) =>
  game.entityAssets.selectAvailableAssetVariant(...args);
export const resetEntityPool = (game, ...args) => game.entityAssets.resetEntityPool(...args);
export const initializeEntityActionState = (game, ...args) =>
  game.entityAssets.initializeEntityActionState(...args);
export const initializeEntityFromDescriptor = (game, ...args) =>
  game.entityAssets.initializeEntityFromDescriptor(...args);

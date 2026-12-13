/** Original-call compatibility belongs to tests; production calls component methods. */
export * from '../../dist/game/entities/motion.js';
export const triggerRendererBoundaryResponse = (game, ...args) =>
  game.motion.triggerRendererBoundaryResponse(...args);
export const stopEntityHorizontalMotion = (game, ...args) =>
  game.motion.stopEntityHorizontalMotion(...args);
export const setFacing = (game, ...args) => game.motion.setFacing(...args);
export const advanceEntityHorizontalMotionAndFacing = (game, ...args) =>
  game.motion.advanceEntityHorizontalMotionAndFacing(...args);
export const snapshotEntityGeometryAndFacing = (game, ...args) =>
  game.motion.snapshotEntityGeometryAndFacing(...args);
export const updateProjectedEntityPositions = (game, ...args) =>
  game.motion.updateProjectedEntityPositions(...args);

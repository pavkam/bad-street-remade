import { EntityKind } from '../../game/entities/kinds.js';
import { poseSheet } from './sheet.js';

/** The pose sheets of the Fatty (see `poseSheet` for the naming and ordering rules). */
export const fattyPoses = {
  [EntityKind.Fatty]: poseSheet('fatty', {
    WalkWide: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 84 },
    },
    WalkUpright: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 84 },
    },
    WalkForward: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 23, bottomInset: 0, height: 84 },
    },
    WalkBent: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 3, width: 21, bottomInset: 0, height: 84 },
    },
    StrikeReady: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 82 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 38 },
    },
    BellyStrike: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 84 },
    },
  }),
};

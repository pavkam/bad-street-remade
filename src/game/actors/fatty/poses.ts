import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../../../data/poses/sheet.js';

/** The Fatty's poses, in the order its sprite sheet holds them (never sort it). */
export const fattySheet = poseSheet('fatty', {
  WalkWide: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 1 },
  WalkUpright: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 3 },
  WalkForward: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 1 },
  WalkBent: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 3 },
  StrikeReady: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
  Grounded: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 20 } },
  BellyStrike: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
});

export const fattyPoses = {
  [EntityKind.Fatty]: fattySheet,
};

import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Fatty's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'fatty',
  {
    WalkWide: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 2 },
    WalkUpright: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 6 },
    WalkForward: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 2 },
    WalkBent: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 6 },
    StrikeReady: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    Grounded: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 40 } },
    BellyStrike: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkForward',
    recoil: 'StrikeReady',
    grounded: 'Grounded',
    reel: 'BellyStrike',
  },
);

export const poses = {
  [EntityKind.Fatty]: sheet,
};

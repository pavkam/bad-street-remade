import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Mafioso's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'mafioso',
  {
    WalkWide: { anchor: 40, hurt: { near: 12, far: 26, floor: 24, ceiling: 80 } },
    WalkUpright: { anchor: 40, hurt: { near: 16, far: 26, floor: 24, ceiling: 80 }, bearing: 2 },
    WalkStep: { anchor: 40, hurt: { near: 16, far: 26, floor: 24, ceiling: 80 }, bearing: 2 },
    KnifeForward: { anchor: 40, hurt: { near: 8, far: 22, floor: 24, ceiling: 72 } },
    KneeRaised: { anchor: 48, hurt: { near: 20, far: 38, floor: 24, ceiling: 74 } },
    Grounded: { anchor: 48, hurt: { near: 8, far: 38, floor: 4, ceiling: 26 } },
    FallingSeated: { anchor: 36, hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    BladeRaised: { anchor: 40, hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    Head: { anchor: 40, hurt: { near: 6, far: 20, floor: 4, ceiling: 32 } },
    KnifeLow: { anchor: 40, hurt: { near: 16, far: 26, floor: 24, ceiling: 80 } },
    KnifeRetracted: { anchor: 40, hurt: { near: 16, far: 26, floor: 24, ceiling: 80 } },
    BladeOverhead: { anchor: 40, hurt: { near: 16, far: 26, floor: 24, ceiling: 80 } },
    StrikeRecover: { anchor: 40, hurt: { near: 16, far: 26, floor: 24, ceiling: 80 }, bearing: 4 },
    CurledForward: {
      anchor: 72,
      hurt: { near: 10, far: 34, floor: 0, ceiling: 82 },
      bearing: 2,
      bottomInset: 2,
    },
    CurledSide: {
      anchor: 72,
      hurt: { near: 10, far: 34, floor: 0, ceiling: 82 },
      bearing: 8,
      bottomInset: 2,
    },
    CurledBack: {
      anchor: 72,
      hurt: { near: 10, far: 34, floor: 0, ceiling: 82 },
      bearing: 14,
      bottomInset: 2,
    },
    CurledLow: {
      anchor: 72,
      hurt: { near: 10, far: 34, floor: 0, ceiling: 82 },
      bearing: 4,
      bottomInset: 2,
    },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkStep',
    recoil: 'KneeRaised',
    grounded: 'Grounded',
    reel: 'FallingSeated',
    head: 'Head',
    flinch: 'KnifeLow',
  },
);

/** The MafiosoBlade's poses, in the order its sprite sheet holds them (never sort it). */
export const bladeSheet = poseSheet('mafioso-blade', {
  Horizontal: {
    anchor: 24,
    hurt: { near: 256, far: 256, floor: 254, ceiling: 254 },
    bottomInset: 32,
  },
  Diagonal: { anchor: 24, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 }, bottomInset: 2 },
});

export const poses = {
  [EntityKind.Mafioso]: sheet,
  [EntityKind.MafiosoBlade]: bladeSheet,
};

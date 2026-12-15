import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Mafioso's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'mafioso',
  {
    WalkWide: { anchor: 20, hurt: { near: 6, far: 13, floor: 12, ceiling: 40 } },
    WalkUpright: { anchor: 20, hurt: { near: 8, far: 13, floor: 12, ceiling: 40 }, bearing: 1 },
    WalkStep: { anchor: 20, hurt: { near: 8, far: 13, floor: 12, ceiling: 40 }, bearing: 1 },
    KnifeForward: { anchor: 20, hurt: { near: 4, far: 11, floor: 12, ceiling: 36 } },
    KneeRaised: { anchor: 24, hurt: { near: 10, far: 19, floor: 12, ceiling: 37 } },
    Grounded: { anchor: 24, hurt: { near: 4, far: 19, floor: 2, ceiling: 13 } },
    FallingSeated: { anchor: 18, hurt: { near: 5, far: 12, floor: 12, ceiling: 37 } },
    BladeRaised: { anchor: 20, hurt: { near: 5, far: 12, floor: 12, ceiling: 37 } },
    Head: { anchor: 20, hurt: { near: 3, far: 10, floor: 2, ceiling: 16 } },
    KnifeLow: { anchor: 20, hurt: { near: 8, far: 13, floor: 12, ceiling: 40 } },
    KnifeRetracted: { anchor: 20, hurt: { near: 8, far: 13, floor: 12, ceiling: 40 } },
    BladeOverhead: { anchor: 20, hurt: { near: 8, far: 13, floor: 12, ceiling: 40 } },
    StrikeRecover: { anchor: 20, hurt: { near: 8, far: 13, floor: 12, ceiling: 40 }, bearing: 2 },
    CurledForward: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      bearing: 1,
      bottomInset: 2,
    },
    CurledSide: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      bearing: 4,
      bottomInset: 2,
    },
    CurledBack: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      bearing: 7,
      bottomInset: 2,
    },
    CurledLow: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      bearing: 2,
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
    anchor: 12,
    hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
    bottomInset: 32,
  },
  Diagonal: { anchor: 12, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, bottomInset: 2 },
});

export const poses = {
  [EntityKind.Mafioso]: sheet,
  [EntityKind.MafiosoBlade]: bladeSheet,
};

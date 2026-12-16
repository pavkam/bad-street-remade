import { EntityKind } from '../../entities/kinds.js';
import { Band, UNTOUCHABLE } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Mafioso's poses. */
export const sheet = poseSheet(
  'mafioso',
  {
    WalkWide: { hurt: { near: 12, far: 26, ...Band.standing } },
    WalkUpright: { bearing: 2 },
    WalkStep: { bearing: 2 },
    KnifeForward: { hurt: { near: 8, far: 22, floor: 24, ceiling: 72 } },
    KneeRaised: { anchor: 48, hurt: { near: 20, far: 38, floor: 24, ceiling: 74 } },
    Grounded: { anchor: 48, hurt: { near: 8, far: 38, floor: 4, ceiling: 26 } },
    FallingSeated: { anchor: 36, hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    BladeRaised: { hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    Head: { hurt: { near: 6, far: 20, floor: 4, ceiling: 32 } },
    KnifeLow: {},
    KnifeRetracted: {},
    BladeOverhead: {},
    StrikeRecover: { bearing: 4 },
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
  undefined,
  { common: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing } } },
);

/** The MafiosoBlade's poses. */
export const bladeSheet = poseSheet('mafioso-blade', {
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 32,
  },
  Diagonal: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 2 },
});

export const poses = {
  [EntityKind.Mafioso]: sheet,
  [EntityKind.MafiosoBlade]: bladeSheet,
};

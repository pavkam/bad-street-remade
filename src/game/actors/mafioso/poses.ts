import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span, UNTOUCHABLE } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Mafioso's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'mafioso',
  {
    WalkWide: { anchor: 40, hurt: { near: 12, far: 26, ...Band.standing } },
    WalkUpright: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing }, bearing: 2 },
    WalkStep: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing }, bearing: 2 },
    KnifeForward: { anchor: 40, hurt: { near: 8, far: 22, floor: 24, ceiling: 72 } },
    KneeRaised: { anchor: 48, hurt: { near: 20, far: 38, floor: 24, ceiling: 74 } },
    Grounded: { anchor: 48, hurt: { near: 8, far: 38, floor: 4, ceiling: 26 } },
    FallingSeated: { anchor: 36, hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    BladeRaised: { anchor: 40, hurt: { near: 10, far: 24, floor: 24, ceiling: 74 } },
    Head: { anchor: 40, hurt: { near: 6, far: 20, floor: 4, ceiling: 32 } },
    KnifeLow: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing } },
    KnifeRetracted: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing } },
    BladeOverhead: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing } },
    StrikeRecover: { anchor: 40, hurt: { near: 16, far: 26, ...Band.standing }, bearing: 4 },
    CurledForward: {
      anchor: 72,
      hurt: body(Span.broad, Band.curled),
      bearing: 2,
      bottomInset: 2,
    },
    CurledSide: {
      anchor: 72,
      hurt: body(Span.broad, Band.curled),
      bearing: 8,
      bottomInset: 2,
    },
    CurledBack: {
      anchor: 72,
      hurt: body(Span.broad, Band.curled),
      bearing: 14,
      bottomInset: 2,
    },
    CurledLow: {
      anchor: 72,
      hurt: body(Span.broad, Band.curled),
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
    hurt: UNTOUCHABLE,
    bottomInset: 32,
  },
  Diagonal: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 2 },
});

export const poses = {
  [EntityKind.Mafioso]: sheet,
  [EntityKind.MafiosoBlade]: bladeSheet,
};

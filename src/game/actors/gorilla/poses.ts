import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Gorilla's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'gorilla',
  {
    KnuckleStand: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    WalkBent: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    WalkTall: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    LeapTucked: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      bottomInset: 42,
      picture: 'KnuckleStand',
    },
    LeapExtended: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    Grounded: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    ArmDrawn: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    ArmExtended: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 1 },
    Landing: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      bottomInset: 42,
      picture: 'WalkTall',
    },
  },
  {
    stance: 'KnuckleStand',
    walkSecond: 'WalkBent',
    walkThird: 'WalkTall',
    recoil: 'LeapExtended',
    grounded: 'Grounded',
    reel: 'ArmDrawn',
    head: 'Landing',
  },
);

/** The GorillaAttack's poses, in the order its sprite sheet holds them (never sort it). */
export const attackSheet = poseSheet('gorilla-attack', {
  ArmFirst: { anchor: 12, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, bottomInset: 6 },
  ArmSecond: { anchor: 12, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  Banana: {
    anchor: 12,
    hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
    bearing: 1,
    bottomInset: 20,
    height: 18,
  },
});

export const poses = {
  [EntityKind.Gorilla]: sheet,
  [EntityKind.GorillaAttack]: attackSheet,
};

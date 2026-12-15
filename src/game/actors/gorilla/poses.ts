import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Gorilla's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'gorilla',
  {
    KnuckleStand: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    WalkBent: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    WalkTall: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    LeapTucked: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
      bottomInset: 42,
      picture: 'KnuckleStand',
    },
    LeapExtended: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    Grounded: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    ArmDrawn: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    ArmExtended: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 2 },
    Landing: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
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
  ArmFirst: { anchor: 24, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 }, bottomInset: 6 },
  ArmSecond: { anchor: 24, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 } },
  Banana: {
    anchor: 24,
    hurt: { near: 256, far: 256, floor: 254, ceiling: 254 },
    bearing: 2,
    bottomInset: 20,
    height: 18,
  },
});

export const poses = {
  [EntityKind.Gorilla]: sheet,
  [EntityKind.GorillaAttack]: attackSheet,
};

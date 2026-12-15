import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../../../data/poses/sheet.js';

/** The Granny's poses, in the order its sprite sheet holds them (never sort it). */
export const grannySheet = poseSheet('granny', {
  WalkWide: { anchor: 24, hurt: { near: 8, far: 18, floor: 5, ceiling: 32 }, bearing: 4 },
  WalkUpright: { anchor: 24, hurt: { near: 9, far: 18, floor: 5, ceiling: 32 }, bearing: 6 },
  StepForward: { anchor: 24, hurt: { near: 8, far: 18, floor: 5, ceiling: 32 }, bearing: 4 },
  FeetTogether: { anchor: 24, hurt: { near: 9, far: 18, floor: 5, ceiling: 32 }, bearing: 6 },
  LeanForward: { anchor: 20, hurt: { near: 7, far: 19, floor: 5, ceiling: 32 }, bearing: 4 },
  Grounded: { anchor: 24, hurt: { near: 13, far: 20, floor: 5, ceiling: 20 } },
  Seated: { anchor: 24, hurt: { near: 13, far: 20, floor: 5, ceiling: 25 } },
  PurseRaised: { anchor: 24, hurt: { near: 17, far: 24, floor: 5, ceiling: 32 }, bearing: 4 },
  Head: { anchor: 24, hurt: { near: 0, far: 0, floor: 0, ceiling: 0 }, bearing: 7 },
  PurseDrawn: { anchor: 24, hurt: { near: 17, far: 24, floor: 5, ceiling: 32 } },
  Blank: { anchor: 24, hurt: { near: 17, far: 24, floor: 0, ceiling: 0 }, blank: true },
});

/** The GrannyPurse's poses, in the order its sprite sheet holds them (never sort it). */
export const grannyPurseSheet = poseSheet('granny-purse', {
  Purse: { anchor: 12, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, bottomInset: 16 },
});

export const grannyPoses = {
  [EntityKind.Granny]: grannySheet,
  [EntityKind.GrannyPurse]: grannyPurseSheet,
};

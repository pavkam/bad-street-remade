import { EntityKind } from '../../entities/kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The Granny's poses. */
export const sheet = poseSheet(
  'granny',
  {
    WalkWide: { anchor: 48, hurt: { near: 16, far: 36, floor: 10, ceiling: 64 }, bearing: 8 },
    WalkUpright: { anchor: 48, hurt: { near: 18, far: 36, floor: 10, ceiling: 64 }, bearing: 12 },
    StepForward: {
      anchor: 48,
      hurt: { near: 16, far: 36, floor: 10, ceiling: 64 },
      bearing: 8,
      picture: 'WalkWide',
    },
    FeetTogether: {
      anchor: 48,
      hurt: { near: 18, far: 36, floor: 10, ceiling: 64 },
      bearing: 12,
      picture: 'WalkUpright',
    },
    LeanForward: { anchor: 40, hurt: { near: 14, far: 38, floor: 10, ceiling: 64 }, bearing: 8 },
    Grounded: { anchor: 48, hurt: { near: 26, far: 40, floor: 10, ceiling: 40 } },
    Seated: { anchor: 48, hurt: { near: 26, far: 40, floor: 10, ceiling: 50 } },
    PurseRaised: { anchor: 48, hurt: { near: 34, far: 48, floor: 10, ceiling: 64 }, bearing: 8 },
    Head: { anchor: 48, hurt: { near: 0, far: 0, floor: 0, ceiling: 0 }, bearing: 14 },
    PurseDrawn: { anchor: 48, hurt: { near: 34, far: 48, floor: 10, ceiling: 64 } },
    Blank: {
      anchor: 48,
      hurt: { near: 34, far: 48, floor: 0, ceiling: 0 },
      picture: BLANK_PICTURE,
    },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'StepForward',
    walkFourth: 'FeetTogether',
    recoil: 'LeanForward',
    grounded: 'Grounded',
    reel: 'Seated',
    head: 'Head',
    flinch: 'PurseDrawn',
  },
);

/** The GrannyPurse's poses. */
export const purseSheet = poseSheet(
  'granny-purse',
  {
    Purse: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 16 },
    // The purse's second and third drawings are the diagonal and the horizontal blast: it bursts
    // into the same pictures the karate guy's hands throw.
    BlastDiagonal: {
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 14,
      picture: 'karate-hands/diagonal.bmp',
    },
    BlastHorizontal: {
      anchor: 24,
      hurt: UNTOUCHABLE,
      bottomInset: 4,
      picture: 'karate-hands/horizontal.bmp',
    },
  },
  { thrownFirst: 'Purse', thrownSecond: 'BlastDiagonal', fuseBlast: 'BlastHorizontal' },
);

export const poses = {
  [EntityKind.Granny]: sheet,
  [EntityKind.GrannyPurse]: purseSheet,
};

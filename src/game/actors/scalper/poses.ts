import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

// The hurt box of a pose numbered 128 or more is the box of the player's pose 128 lower: the
// original doubles the number in one byte before indexing the table, and the game really hits
// these poses by that box. Each such pose below states that box as its own.

/** The Scalper's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'scalper',
  {
    WalkUpright: { anchor: 24, hurt: { near: 7, far: 16, floor: 38, ceiling: 58 }, bearing: 2 },
    WalkWide: { anchor: 24, hurt: { near: 4, far: 13, floor: 37, ceiling: 61 } },
    WalkForward: { anchor: 24, hurt: { near: 10, far: 17, floor: 14, ceiling: 39 } },
    OpenCoat: { anchor: 24, hurt: { near: 3, far: 11, floor: 14, ceiling: 36 } },
  },
  { stance: 'WalkUpright', walkSecond: 'WalkWide', walkThird: 'WalkForward', openCoat: 'OpenCoat' },
);

/** The InvisibleScalper's poses, in the order its sprite sheet holds them (never sort it). */
export const invisibleSheet = poseSheet(
  'invisible-scalper',
  {
    BlankA: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankB: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankC: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankD: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankE: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankF: {
      anchor: 24,
      hurt: { near: 4, far: 13, floor: 14, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankG: {
      anchor: 24,
      hurt: { near: 8, far: 14, floor: 14, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankH: {
      anchor: 24,
      hurt: { near: 8, far: 14, floor: 14, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    BlankI: {
      anchor: 24,
      hurt: { near: 7, far: 14, floor: 14, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
  },
  { stance: 'BlankA', walkSecond: 'BlankB', walkThird: 'BlankC', openCoat: 'BlankD' },
);

export const poses = {
  [EntityKind.Scalper]: sheet,
  [EntityKind.InvisibleScalper]: invisibleSheet,
};

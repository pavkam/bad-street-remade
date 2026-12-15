import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

// The hurt box of a pose numbered 128 or more is the box of the player's pose 128 lower: the
// original doubles the number in one byte before indexing the table, and the game really hits
// these poses by that box. Each such pose below states that box as its own.

/** The Scalper's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'scalper',
  {
    WalkUpright: { anchor: 48, hurt: { near: 14, far: 32, floor: 76, ceiling: 116 }, bearing: 4 },
    WalkWide: { anchor: 48, hurt: { near: 8, far: 26, floor: 74, ceiling: 122 } },
    WalkForward: { anchor: 48, hurt: { near: 20, far: 34, floor: 28, ceiling: 78 } },
    OpenCoat: { anchor: 48, hurt: { near: 6, far: 22, floor: 28, ceiling: 72 } },
  },
  { stance: 'WalkUpright', walkSecond: 'WalkWide', walkThird: 'WalkForward', openCoat: 'OpenCoat' },
);

/** The InvisibleScalper's poses, in the order its sprite sheet holds them (never sort it). */
export const invisibleSheet = poseSheet(
  'invisible-scalper',
  {
    BlankA: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankB: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankC: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankD: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankE: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankF: {
      anchor: 48,
      hurt: { near: 8, far: 26, floor: 28, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankG: {
      anchor: 48,
      hurt: { near: 16, far: 28, floor: 28, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankH: {
      anchor: 48,
      hurt: { near: 16, far: 28, floor: 28, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
    BlankI: {
      anchor: 48,
      hurt: { near: 14, far: 28, floor: 28, ceiling: 80 },
      picture: BLANK_PICTURE,
    },
  },
  { stance: 'BlankA', walkSecond: 'BlankB', walkThird: 'BlankC', openCoat: 'BlankD' },
);

export const poses = {
  [EntityKind.Scalper]: sheet,
  [EntityKind.InvisibleScalper]: invisibleSheet,
};

import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The Scalper's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet('scalper', {
  WalkUpright: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, bearing: 2 },
  WalkWide: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  WalkForward: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  OpenCoat: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
});

/** The InvisibleScalper's poses, in the order its sprite sheet holds them (never sort it). */
export const invisibleSheet = poseSheet('invisible-scalper', {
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
    hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
    picture: BLANK_PICTURE,
  },
  BlankG: {
    anchor: 24,
    hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
    picture: BLANK_PICTURE,
  },
  BlankH: {
    anchor: 24,
    hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
    picture: BLANK_PICTURE,
  },
  BlankI: {
    anchor: 24,
    hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
    picture: BLANK_PICTURE,
  },
});

export const poses = {
  [EntityKind.Scalper]: sheet,
  [EntityKind.InvisibleScalper]: invisibleSheet,
};

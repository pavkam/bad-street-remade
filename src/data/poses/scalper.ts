import { EntityKind } from '../../game/entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from './sheet.js';

/** The pose sheets of the Scalper, InvisibleScalper (see `poseSheet` for the naming and ordering rules). */
export const scalperPoses = {
  [EntityKind.Scalper]: poseSheet('scalper', {
    WalkUpright: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 2, width: 18, bottomInset: 0, height: 42 },
    },
    WalkWide: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
    WalkForward: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 42 },
    },
    OpenCoat: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
  }),
  [EntityKind.InvisibleScalper]: poseSheet(
    'invisible-scalper',
    {
      BlankA: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankB: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankC: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankD: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankE: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankF: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankG: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankH: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      BlankI: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
    },
    {
      BlankA: BLANK_PICTURE,
      BlankB: BLANK_PICTURE,
      BlankC: BLANK_PICTURE,
      BlankD: BLANK_PICTURE,
      BlankE: BLANK_PICTURE,
      BlankF: BLANK_PICTURE,
      BlankG: BLANK_PICTURE,
      BlankH: BLANK_PICTURE,
      BlankI: BLANK_PICTURE,
    },
  ),
};

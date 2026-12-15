import { EntityKind } from '../../game/entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from './sheet.js';

/** The pose sheets of the Granny, GrannyPurse (see `poseSheet` for the naming and ordering rules). */
export const grannyPoses = {
  [EntityKind.Granny]: poseSheet(
    'granny',
    {
      WalkWide: {
        anchor: 24,
        hurt: { near: 8, far: 18, floor: 5, ceiling: 32 },
        drawn: { bearing: 4, width: 18, bottomInset: 0, height: 62 },
      },
      WalkUpright: {
        anchor: 24,
        hurt: { near: 9, far: 18, floor: 5, ceiling: 32 },
        drawn: { bearing: 6, width: 15, bottomInset: 0, height: 62 },
      },
      StepForward: {
        anchor: 24,
        hurt: { near: 8, far: 18, floor: 5, ceiling: 32 },
        drawn: { bearing: 4, width: 18, bottomInset: 0, height: 62 },
      },
      FeetTogether: {
        anchor: 24,
        hurt: { near: 9, far: 18, floor: 5, ceiling: 32 },
        drawn: { bearing: 6, width: 15, bottomInset: 0, height: 62 },
      },
      LeanForward: {
        anchor: 20,
        hurt: { near: 7, far: 19, floor: 5, ceiling: 32 },
        drawn: { bearing: 4, width: 20, bottomInset: 0, height: 62 },
      },
      Grounded: {
        anchor: 24,
        hurt: { near: 13, far: 20, floor: 5, ceiling: 20 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 26 },
      },
      Seated: {
        anchor: 24,
        hurt: { near: 13, far: 20, floor: 5, ceiling: 25 },
        drawn: { bearing: 0, width: 20, bottomInset: 0, height: 62 },
      },
      PurseRaised: {
        anchor: 24,
        hurt: { near: 17, far: 24, floor: 5, ceiling: 32 },
        drawn: { bearing: 4, width: 20, bottomInset: 0, height: 84 },
      },
      Head: {
        anchor: 24,
        hurt: { near: 0, far: 0, floor: 0, ceiling: 0 },
        drawn: { bearing: 7, width: 13, bottomInset: 0, height: 20 },
      },
      PurseDrawn: {
        anchor: 24,
        hurt: { near: 17, far: 24, floor: 5, ceiling: 32 },
        drawn: { bearing: 0, width: 21, bottomInset: 0, height: 84 },
      },
      Blank: {
        anchor: 24,
        hurt: { near: 17, far: 24, floor: 0, ceiling: 0 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
    },
    { StepForward: 'WalkWide', FeetTogether: 'WalkUpright', Blank: BLANK_PICTURE },
  ),
  [EntityKind.GrannyPurse]: poseSheet('granny-purse', {
    Purse: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 16, height: 18 },
    },
  }),
};

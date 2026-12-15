import { EntityKind } from '../../game/entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from './sheet.js';

/** The pose sheets of the KarateGuy, KarateHands (see `poseSheet` for the naming and ordering rules). */
export const karatePoses = {
  [EntityKind.KarateGuy]: poseSheet(
    'karate-guy',
    {
      RollSide: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 23, bottomInset: 0, height: 42 },
      },
      RollTucked: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
      },
      RollFront: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 23, bottomInset: 0, height: 42 },
      },
      Blank: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
      Standing: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 1, width: 23, bottomInset: 0, height: 80 },
      },
      Grounded: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 38 },
      },
      Followup: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 22, bottomInset: 16, height: 62 },
      },
      Block: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 84 },
      },
      Strike: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 4, width: 20, bottomInset: 0, height: 80 },
      },
    },
    { Blank: BLANK_PICTURE },
  ),
  [EntityKind.KarateHands]: poseSheet('karate-hands', {
    Diagonal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 9, bottomInset: 14, height: 24 },
    },
    Horizontal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 4, height: 28 },
    },
  }),
};

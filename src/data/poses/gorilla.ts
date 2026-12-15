import { EntityKind } from '../../game/entities/kinds.js';
import { poseSheet } from './sheet.js';

/** The pose sheets of the Gorilla, GorillaAttack (see `poseSheet` for the naming and ordering rules). */
export const gorillaPoses = {
  [EntityKind.Gorilla]: poseSheet(
    'gorilla',
    {
      KnuckleStand: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 72 },
      },
      WalkBent: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 68 },
      },
      WalkTall: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 68 },
      },
      LeapTucked: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 42, height: 72 },
      },
      LeapExtended: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 68 },
      },
      Grounded: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
      },
      ArmDrawn: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 82 },
      },
      ArmExtended: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 1, width: 23, bottomInset: 0, height: 82 },
      },
      Landing: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 40 },
        drawn: { bearing: 0, width: 24, bottomInset: 42, height: 68 },
      },
    },
    { LeapTucked: 'KnuckleStand', Landing: 'WalkTall' },
  ),
  [EntityKind.GorillaAttack]: poseSheet('gorilla-attack', {
    ArmFirst: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 6, height: 18 },
    },
    ArmSecond: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 11, bottomInset: 0, height: 20 },
    },
    Banana: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 1, width: 9, bottomInset: 20, height: 18 },
    },
  }),
};

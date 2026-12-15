import { EntityKind } from '../../game/entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from './sheet.js';

/** The pose sheets of the Bulldog (see `poseSheet` for the naming and ordering rules). */
export const bulldogPoses = {
  [EntityKind.Bulldog]: poseSheet(
    'bulldog',
    {
      SitWide: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 2, width: 22, bottomInset: 0, height: 40 },
      },
      SitUpright: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 3, width: 21, bottomInset: 0, height: 42 },
      },
      CrouchWide: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 2, width: 22, bottomInset: 0, height: 40 },
      },
      CrouchUpright: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 3, width: 21, bottomInset: 0, height: 42 },
      },
      Leap: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 2, width: 22, bottomInset: 0, height: 54 },
      },
      Grounded: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 1, width: 23, bottomInset: 0, height: 30 },
      },
      Bark: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 3, width: 21, bottomInset: 0, height: 42 },
      },
      CrouchTurn: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 2, width: 22, bottomInset: 0, height: 42 },
      },
      FaceFront: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 2, width: 22, bottomInset: 0, height: 42 },
      },
      Blank: {
        anchor: 24,
        hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
    },
    { CrouchWide: 'SitWide', CrouchUpright: 'SitUpright', Blank: BLANK_PICTURE },
  ),
};

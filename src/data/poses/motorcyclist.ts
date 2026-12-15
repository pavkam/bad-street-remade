import { EntityKind } from '../../game/entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from './sheet.js';

/** The pose sheets of the Motorcyclist (see `poseSheet` for the naming and ordering rules). */
export const motorcyclistPoses = {
  [EntityKind.Motorcyclist]: poseSheet(
    'motorcyclist',
    {
      RideForward: {
        anchor: 48,
        hurt: { near: 35, far: 40, floor: 20, ceiling: 55 },
        drawn: { bearing: 0, width: 48, bottomInset: 0, height: 72 },
      },
      RideCrouched: {
        anchor: 48,
        hurt: { near: 35, far: 40, floor: 20, ceiling: 55 },
        drawn: { bearing: 0, width: 48, bottomInset: 0, height: 72 },
      },
      ImpactRaised: {
        anchor: 48,
        hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
        drawn: { bearing: 0, width: 48, bottomInset: 0, height: 82 },
      },
      ImpactRecoil: {
        anchor: 48,
        hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
        drawn: { bearing: 0, width: 48, bottomInset: 0, height: 78 },
      },
      Hidden: {
        anchor: 48,
        hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
    },
    { Hidden: BLANK_PICTURE },
  ),
};

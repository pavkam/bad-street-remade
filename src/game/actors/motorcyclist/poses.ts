import { EntityKind } from '../../entities/kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The Motorcyclist's poses. */
export const sheet = poseSheet(
  'motorcyclist',
  {
    RideForward: { anchor: 96, hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    RideCrouched: { anchor: 96, hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    ImpactRaised: { anchor: 96, hurt: UNTOUCHABLE },
    ImpactRecoil: { anchor: 96, hurt: UNTOUCHABLE },
    Hidden: {
      anchor: 96,
      hurt: UNTOUCHABLE,
      picture: BLANK_PICTURE,
    },
  },
  { recoveryHidden: 'Hidden', recoveryRide: 'RideForward', recoveryCrouched: 'RideCrouched' },
);

export const poses = {
  [EntityKind.Motorcyclist]: sheet,
};

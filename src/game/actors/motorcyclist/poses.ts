import { EntityKind } from '../../entities/kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Motorcyclist's poses. */
export const sheet = poseSheet(
  'motorcyclist',
  {
    RideForward: { hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    RideCrouched: { hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
    ImpactRaised: { hurt: UNTOUCHABLE },
    ImpactRecoil: { hurt: UNTOUCHABLE },
    Hidden: {
      anchor: 96,
      hurt: UNTOUCHABLE,
      picture: null,
    },
  },
  { recoveryHidden: 'Hidden', recoveryRide: 'RideForward', recoveryCrouched: 'RideCrouched' },
  { common: { anchor: 96 } },
);

export const poses = {
  [EntityKind.Motorcyclist]: sheet,
};

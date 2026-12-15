import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../../../data/poses/sheet.js';

/** The Motorcyclist's poses, in the order its sprite sheet holds them (never sort it). */
export const motorcyclistSheet = poseSheet('motorcyclist', {
  RideForward: { anchor: 48, hurt: { near: 35, far: 40, floor: 20, ceiling: 55 } },
  RideCrouched: { anchor: 48, hurt: { near: 35, far: 40, floor: 20, ceiling: 55 } },
  ImpactRaised: { anchor: 48, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  ImpactRecoil: { anchor: 48, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  Hidden: { anchor: 48, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, blank: true },
});

export const motorcyclistPoses = {
  [EntityKind.Motorcyclist]: motorcyclistSheet,
};

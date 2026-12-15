import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The Motorcyclist's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet('motorcyclist', {
  RideForward: { anchor: 96, hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
  RideCrouched: { anchor: 96, hurt: { near: 70, far: 80, floor: 40, ceiling: 110 } },
  ImpactRaised: { anchor: 96, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 } },
  ImpactRecoil: { anchor: 96, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 } },
  Hidden: {
    anchor: 96,
    hurt: { near: 256, far: 256, floor: 254, ceiling: 254 },
    picture: BLANK_PICTURE,
  },
});

export const poses = {
  [EntityKind.Motorcyclist]: sheet,
};

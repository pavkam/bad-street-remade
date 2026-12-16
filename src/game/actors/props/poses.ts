import { EntityKind } from '../../entities/kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { NO_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The SpeechBubble's poses. */
export const speechBubbleSheet = poseSheet(
  'speech-bubble',
  {
    Exclamation: { anchor: 48, hurt: UNTOUCHABLE },
    NiceDog: { anchor: 48, hurt: UNTOUCHABLE },
    Brute: { anchor: 48, hurt: UNTOUCHABLE },
    // The original reached this picture by the motorcyclist's pose number (verified by the pins).
    RiderCrouched: {
      anchor: 96,
      hurt: { near: 70, far: 80, floor: 40, ceiling: 110 },
      picture: 'motorcyclist/ride-crouched',
    },
  },
  { recoveryHidden: 'RiderCrouched', recoveryRide: 'Exclamation', recoveryCrouched: 'NiceDog' },
);

/** The FlyingHeart's poses. */
export const flyingHeartSheet = poseSheet(
  'flying-heart',
  {
    Winged: {
      anchor: 24,
      hurt: { near: 18, far: 32, floor: 28, ceiling: 80 },
      bottomInset: 20,
      height: 14,
    },
    Heart: {
      anchor: 24,
      hurt: { near: 18, far: 34, floor: 28, ceiling: 78 },
      bottomInset: 22,
      height: 10,
    },
    // The heart's blast draws nothing.
    Burst: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: NO_PICTURE,
    },
  },
  { thrownFirst: 'Winged', thrownSecond: 'Heart', fuseBlast: 'Burst' },
);

/** The InvisibleProjectile's poses. */
export const invisibleProjectileSheet = poseSheet(
  'invisible-projectile',
  {
    Hidden: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: NO_PICTURE,
    },
    // The original reached these two pictures by the scalper's pose numbers (verified by the pins).
    ScalperUpright: {
      anchor: 48,
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bearing: 4,
      picture: 'scalper/walk-upright',
    },
    ScalperWide: {
      anchor: 48,
      hurt: { near: 8, far: 26, floor: 74, ceiling: 122 },
      picture: 'scalper/walk-wide',
    },
  },
  { thrownFirst: 'Hidden', thrownSecond: 'ScalperUpright', fuseBlast: 'ScalperWide' },
);

/** The Bomb's poses. */
export const bombSheet = poseSheet(
  'bomb',
  {
    FuseFirst: {
      anchor: 24,
      hurt: { near: 14, far: 28, floor: 28, ceiling: 78 },
      bottomInset: 20,
      height: 22,
    },
    FuseSecond: {
      anchor: 24,
      hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
      bottomInset: 20,
      height: 22,
    },
    Explosion: {
      anchor: 24,
      hurt: { near: 10, far: 24, floor: 28, ceiling: 78 },
      bottomInset: 22,
      height: 22,
    },
  },
  { thrownFirst: 'FuseFirst', thrownSecond: 'FuseSecond', fuseBlast: 'Explosion' },
);

export const poses = {
  [EntityKind.SpeechBubble]: speechBubbleSheet,
  [EntityKind.FlyingHeart]: flyingHeartSheet,
  [EntityKind.InvisibleProjectile]: invisibleProjectileSheet,
  [EntityKind.Bomb]: bombSheet,
};

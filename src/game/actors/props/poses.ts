import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The SpeechBubble's poses, in the order its sprite sheet holds them (never sort it). */
export const speechBubbleSheet = poseSheet('speech-bubble', {
  Exclamation: { anchor: 48, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 } },
  NiceDog: { anchor: 48, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 } },
  Brute: { anchor: 48, hurt: { near: 256, far: 256, floor: 254, ceiling: 254 } },
});

/** The FlyingHeart's poses, in the order its sprite sheet holds them (never sort it). */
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
  },
  { thrownFirst: 'Winged', thrownSecond: 'Heart' },
);

/** The InvisibleProjectile's poses, in the order its sprite sheet holds them (never sort it). */
export const invisibleProjectileSheet = poseSheet(
  'invisible-projectile',
  {
    Blank: {
      anchor: 24,
      hurt: { near: 6, far: 42, floor: 6, ceiling: 36 },
      picture: BLANK_PICTURE,
    },
  },
  { thrownFirst: 'Blank' },
);

/** The Bomb's poses, in the order its sprite sheet holds them (never sort it). */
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

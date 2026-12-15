import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The SpeechBubble's poses, in the order its sprite sheet holds them (never sort it). */
export const speechBubbleSheet = poseSheet('speech-bubble', {
  Exclamation: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  NiceDog: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  Brute: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
});

/** The FlyingHeart's poses, in the order its sprite sheet holds them (never sort it). */
export const flyingHeartSheet = poseSheet(
  'flying-heart',
  {
    Winged: {
      anchor: 12,
      hurt: { near: 9, far: 16, floor: 14, ceiling: 40 },
      bottomInset: 20,
      height: 14,
    },
    Heart: {
      anchor: 12,
      hurt: { near: 9, far: 17, floor: 14, ceiling: 39 },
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
      anchor: 12,
      hurt: { near: 3, far: 21, floor: 3, ceiling: 18 },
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
      anchor: 12,
      hurt: { near: 7, far: 14, floor: 14, ceiling: 39 },
      bottomInset: 20,
      height: 22,
    },
    FuseSecond: {
      anchor: 12,
      hurt: { near: 5, far: 12, floor: 14, ceiling: 39 },
      bottomInset: 20,
      height: 22,
    },
    Explosion: {
      anchor: 12,
      hurt: { near: 5, far: 12, floor: 14, ceiling: 39 },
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

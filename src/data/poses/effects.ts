import { EntityKind } from '../../game/entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from './sheet.js';

/** The pose sheets of the SpeechBubble, FlyingHeart, InvisibleProjectile, Bomb (see `poseSheet` for the naming and ordering rules). */
export const effectsPoses = {
  [EntityKind.SpeechBubble]: poseSheet('speech-bubble', {
    Exclamation: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 0, height: 42 },
    },
    NiceDog: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 22, bottomInset: 0, height: 42 },
    },
    Brute: {
      anchor: 24,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 42 },
    },
  }),
  [EntityKind.FlyingHeart]: poseSheet('flying-heart', {
    Winged: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 20, height: 14 },
    },
    Heart: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 11, bottomInset: 22, height: 10 },
    },
  }),
  [EntityKind.InvisibleProjectile]: poseSheet(
    'invisible-projectile',
    {
      Blank: {
        anchor: 12,
        hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
        drawn: { bearing: 0, width: 0, bottomInset: 0, height: 0 },
      },
    },
    { Blank: BLANK_PICTURE },
  ),
  [EntityKind.Bomb]: poseSheet('bomb', {
    FuseFirst: {
      anchor: 12,
      hurt: { near: 6, far: 6, floor: 0, ceiling: 20 },
      drawn: { bearing: 0, width: 11, bottomInset: 20, height: 22 },
    },
    FuseSecond: {
      anchor: 12,
      hurt: { near: 6, far: 6, floor: 0, ceiling: 20 },
      drawn: { bearing: 0, width: 11, bottomInset: 20, height: 22 },
    },
    Explosion: {
      anchor: 12,
      hurt: { near: 6, far: 6, floor: 0, ceiling: 20 },
      drawn: { bearing: 0, width: 12, bottomInset: 22, height: 22 },
    },
  }),
};

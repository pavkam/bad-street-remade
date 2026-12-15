import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span, UNTOUCHABLE } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Gorilla's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'gorilla',
  {
    KnuckleStand: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    WalkBent: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    WalkTall: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    LeapTucked: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'KnuckleStand',
    },
    LeapExtended: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    Grounded: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    ArmDrawn: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    ArmExtended: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 2 },
    Landing: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'WalkTall',
    },
  },
  {
    stance: 'KnuckleStand',
    walkSecond: 'WalkBent',
    walkThird: 'WalkTall',
    recoil: 'LeapExtended',
    grounded: 'Grounded',
    reel: 'ArmDrawn',
    head: 'Landing',
  },
);

/** The GorillaAttack's poses, in the order its sprite sheet holds them (never sort it). */
export const attackSheet = poseSheet('gorilla-attack', {
  ArmFirst: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 6 },
  ArmSecond: { anchor: 24, hurt: UNTOUCHABLE },
  Banana: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bearing: 2,
    bottomInset: 20,
    height: 18,
  },
});

export const poses = {
  [EntityKind.Gorilla]: sheet,
  [EntityKind.GorillaAttack]: attackSheet,
};

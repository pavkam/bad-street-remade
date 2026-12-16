import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span, UNTOUCHABLE } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Gorilla's poses. */
export const sheet = poseSheet(
  'gorilla',
  {
    KnuckleStand: {},
    WalkBent: {},
    WalkTall: {},
    LeapTucked: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      bottomInset: 42,
      picture: 'KnuckleStand',
    },
    LeapExtended: {},
    Grounded: {},
    ArmDrawn: {},
    ArmExtended: { bearing: 2 },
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
  undefined,
  { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
);

/** The GorillaAttack's poses. */
export const attackSheet = poseSheet('gorilla-attack', {
  ArmLevel: { anchor: 24, hurt: UNTOUCHABLE, bottomInset: 6 },
  ArmRaised: { anchor: 24, hurt: UNTOUCHABLE },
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

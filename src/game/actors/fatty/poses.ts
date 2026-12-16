import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Fatty's poses. */
export const sheet = poseSheet(
  'fatty',
  {
    WalkWide: { bearing: 2 },
    WalkUpright: { bearing: 6 },
    WalkForward: { bearing: 2 },
    WalkBent: { bearing: 6 },
    StrikeReady: {},
    Grounded: { hurt: body(Span.broad, Band.low) },
    BellyStrike: {},
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkForward',
    recoil: 'StrikeReady',
    grounded: 'Grounded',
    reel: 'BellyStrike',
  },
  undefined,
  { common: { anchor: 48, hurt: body(Span.broad, Band.standing) } },
);

export const poses = {
  [EntityKind.Fatty]: sheet,
};

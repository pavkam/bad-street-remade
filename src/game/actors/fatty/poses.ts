import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Fatty's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'fatty',
  {
    WalkWide: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 2 },
    WalkUpright: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 6 },
    WalkForward: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 2 },
    WalkBent: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 6 },
    StrikeReady: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    Grounded: { anchor: 48, hurt: body(Span.broad, Band.low) },
    BellyStrike: { anchor: 48, hurt: body(Span.broad, Band.standing) },
  },
  {
    stance: 'WalkWide',
    walkSecond: 'WalkUpright',
    walkThird: 'WalkForward',
    recoil: 'StrikeReady',
    grounded: 'Grounded',
    reel: 'BellyStrike',
  },
);

export const poses = {
  [EntityKind.Fatty]: sheet,
};

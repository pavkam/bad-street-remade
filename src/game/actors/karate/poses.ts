import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span, UNTOUCHABLE } from '../shared/bodies.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The KarateGuy's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'karate-guy',
  {
    RollSide: { anchor: 48, hurt: body(Span.broad, Band.low) },
    RollTucked: { anchor: 48, hurt: body(Span.broad, Band.low) },
    RollFront: { anchor: 48, hurt: body(Span.broad, Band.low) },
    Blank: {
      anchor: 48,
      hurt: body(Span.broad, Band.low),
      picture: BLANK_PICTURE,
    },
    Standing: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 2 },
    Grounded: { anchor: 48, hurt: body(Span.broad, Band.low) },
    Followup: { anchor: 48, hurt: body(Span.broad, Band.standing), bottomInset: 16 },
    Block: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    Strike: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 8 },
  },
  {
    stance: 'RollSide',
    walkSecond: 'RollTucked',
    walkThird: 'RollFront',
    recoil: 'Standing',
    grounded: 'Grounded',
    reel: 'Followup',
    head: 'Strike',
  },
);

/** The KarateHands's poses, in the order its sprite sheet holds them (never sort it). */
export const handsSheet = poseSheet('karate-hands', {
  Diagonal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 14,
  },
  Horizontal: {
    anchor: 24,
    hurt: UNTOUCHABLE,
    bottomInset: 4,
  },
});

export const poses = {
  [EntityKind.KarateGuy]: sheet,
  [EntityKind.KarateHands]: handsSheet,
};

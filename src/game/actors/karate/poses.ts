import { EntityKind } from '../../entities/kinds.js';
import { Band, body, Span, UNTOUCHABLE } from '../shared/bodies.js';
import { NO_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The KarateGuy's poses. */
export const sheet = poseSheet(
  'karate-guy',
  {
    RollSide: { anchor: 48, hurt: body(Span.broad, Band.low) },
    RollTucked: { anchor: 48, hurt: body(Span.broad, Band.low) },
    RollFront: { anchor: 48, hurt: body(Span.broad, Band.low) },
    Hidden: {
      anchor: 48,
      hurt: body(Span.broad, Band.low),
      picture: NO_PICTURE,
    },
    Standing: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 2 },
    Grounded: { anchor: 48, hurt: body(Span.broad, Band.low) },
    ThrowCrouch: { anchor: 48, hurt: body(Span.broad, Band.standing), bottomInset: 16 },
    Block: { anchor: 48, hurt: body(Span.broad, Band.standing) },
    Strike: { anchor: 48, hurt: body(Span.broad, Band.standing), bearing: 8 },
  },
  {
    stance: 'RollSide',
    walkSecond: 'RollTucked',
    walkThird: 'RollFront',
    recoil: 'Standing',
    grounded: 'Grounded',
    reel: 'ThrowCrouch',
    head: 'Strike',
  },
);

/** The KarateHands's poses. */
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

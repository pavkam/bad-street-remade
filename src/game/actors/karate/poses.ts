import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The KarateGuy's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'karate-guy',
  {
    RollSide: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 40 } },
    RollTucked: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 40 } },
    RollFront: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 40 } },
    Blank: {
      anchor: 48,
      hurt: { near: 10, far: 34, floor: 24, ceiling: 40 },
      picture: BLANK_PICTURE,
    },
    Standing: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 2 },
    Grounded: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 40 } },
    Followup: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bottomInset: 16 },
    Block: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 } },
    Strike: { anchor: 48, hurt: { near: 10, far: 34, floor: 24, ceiling: 80 }, bearing: 8 },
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
    hurt: { near: 256, far: 256, floor: 254, ceiling: 254 },
    bottomInset: 14,
  },
  Horizontal: {
    anchor: 24,
    hurt: { near: 256, far: 256, floor: 254, ceiling: 254 },
    bottomInset: 4,
  },
});

export const poses = {
  [EntityKind.KarateGuy]: sheet,
  [EntityKind.KarateHands]: handsSheet,
};

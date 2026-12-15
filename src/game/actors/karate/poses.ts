import { EntityKind } from '../../entities/kinds.js';
import { BLANK_PICTURE, poseSheet } from '../shared/pose-sheet.js';

/** The KarateGuy's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'karate-guy',
  {
    RollSide: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 20 } },
    RollTucked: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 20 } },
    RollFront: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 20 } },
    Blank: {
      anchor: 24,
      hurt: { near: 5, far: 17, floor: 12, ceiling: 20 },
      picture: BLANK_PICTURE,
    },
    Standing: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 1 },
    Grounded: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 20 } },
    Followup: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bottomInset: 16 },
    Block: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 } },
    Strike: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, bearing: 4 },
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
    anchor: 12,
    hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
    bottomInset: 14,
  },
  Horizontal: {
    anchor: 12,
    hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
    bottomInset: 4,
  },
});

export const poses = {
  [EntityKind.KarateGuy]: sheet,
  [EntityKind.KarateHands]: handsSheet,
};

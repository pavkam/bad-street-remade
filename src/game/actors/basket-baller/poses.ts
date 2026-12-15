import { EntityKind } from '../../entities/kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The BasketBaller's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet(
  'basket-baller',
  {
    DribbleAtHip: { anchor: 40, hurt: { near: 12, far: 22, floor: 20, ceiling: 124 }, bearing: 2 },
    DribbleRaised: { anchor: 40, hurt: { near: 8, far: 20, floor: 20, ceiling: 124 } },
    DribbleMid: { anchor: 40, hurt: { near: 8, far: 24, floor: 20, ceiling: 124 } },
    DribbleLow: { anchor: 40, hurt: { near: 10, far: 22, floor: 20, ceiling: 124 } },
    Upright: { anchor: 48, hurt: { near: 12, far: 30, floor: 20, ceiling: 124 } },
    Grounded: { anchor: 40, hurt: { near: 6, far: 46, floor: 6, ceiling: 22 } },
    SideOn: {
      anchor: 40,
      hurt: { near: 12, far: 30, floor: 20, ceiling: 124 },
      picture: 'Upright',
    },
    BallRaised: { anchor: 40, hurt: { near: 18, far: 38, floor: 20, ceiling: 124 } },
    Head: { anchor: 40, hurt: { near: 8, far: 20, floor: 20, ceiling: 60 }, bearing: 4 },
    RaisedKnee: { anchor: 40, hurt: { near: 6, far: 22, floor: 20, ceiling: 110 } },
  },
  {
    stance: 'DribbleAtHip',
    walkSecond: 'DribbleRaised',
    walkThird: 'DribbleMid',
    walkFourth: 'DribbleLow',
    recoil: 'Upright',
    grounded: 'Grounded',
    reel: 'SideOn',
    head: 'Head',
    flinch: 'RaisedKnee',
  },
);

/** The Basketball's poses, in the order its sprite sheet holds them (never sort it). */
export const ballSheet = poseSheet('basketball', {
  Ball: { anchor: 24, hurt: UNTOUCHABLE, bearing: 8 },
});

export const poses = {
  [EntityKind.BasketBaller]: sheet,
  [EntityKind.Basketball]: ballSheet,
};

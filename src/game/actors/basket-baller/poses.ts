import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../../../data/poses/sheet.js';

/** The BasketBaller's poses, in the order its sprite sheet holds them (never sort it). */
export const basketBallerSheet = poseSheet('basket-baller', {
  DribbleAtHip: { anchor: 20, hurt: { near: 6, far: 11, floor: 10, ceiling: 62 }, bearing: 1 },
  DribbleRaised: { anchor: 20, hurt: { near: 4, far: 10, floor: 10, ceiling: 62 } },
  DribbleMid: { anchor: 20, hurt: { near: 4, far: 12, floor: 10, ceiling: 62 } },
  DribbleLow: { anchor: 20, hurt: { near: 5, far: 11, floor: 10, ceiling: 62 } },
  Upright: { anchor: 24, hurt: { near: 6, far: 15, floor: 10, ceiling: 62 } },
  Grounded: { anchor: 20, hurt: { near: 3, far: 23, floor: 3, ceiling: 11 } },
  SideOn: { anchor: 20, hurt: { near: 6, far: 15, floor: 10, ceiling: 62 } },
  BallRaised: { anchor: 20, hurt: { near: 9, far: 19, floor: 10, ceiling: 62 } },
  Head: { anchor: 20, hurt: { near: 4, far: 10, floor: 10, ceiling: 30 }, bearing: 2 },
  RaisedKnee: { anchor: 20, hurt: { near: 3, far: 11, floor: 10, ceiling: 55 } },
});

/** The Basketball's poses, in the order its sprite sheet holds them (never sort it). */
export const basketballSheet = poseSheet('basketball', {
  Ball: { anchor: 12, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, bearing: 4 },
});

export const basketBallerPoses = {
  [EntityKind.BasketBaller]: basketBallerSheet,
  [EntityKind.Basketball]: basketballSheet,
};

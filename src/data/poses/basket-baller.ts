import { EntityKind } from '../../game/entities/kinds.js';
import { poseSheet } from './sheet.js';

/** The pose sheets of the BasketBaller, Basketball (see `poseSheet` for the naming and ordering rules). */
export const basketBallerPoses = {
  [EntityKind.BasketBaller]: poseSheet(
    'basket-baller',
    {
      DribbleAtHip: {
        anchor: 20,
        hurt: { near: 6, far: 11, floor: 10, ceiling: 62 },
        drawn: { bearing: 1, width: 23, bottomInset: 0, height: 126 },
      },
      DribbleRaised: {
        anchor: 20,
        hurt: { near: 4, far: 10, floor: 10, ceiling: 62 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
      },
      DribbleMid: {
        anchor: 20,
        hurt: { near: 4, far: 12, floor: 10, ceiling: 62 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
      },
      DribbleLow: {
        anchor: 20,
        hurt: { near: 5, far: 11, floor: 10, ceiling: 62 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
      },
      Upright: {
        anchor: 24,
        hurt: { near: 6, far: 15, floor: 10, ceiling: 62 },
        drawn: { bearing: 0, width: 16, bottomInset: 0, height: 126 },
      },
      Grounded: {
        anchor: 20,
        hurt: { near: 3, far: 23, floor: 3, ceiling: 11 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 38 },
      },
      SideOn: {
        anchor: 20,
        hurt: { near: 6, far: 15, floor: 10, ceiling: 62 },
        drawn: { bearing: 0, width: 16, bottomInset: 0, height: 126 },
      },
      BallRaised: {
        anchor: 20,
        hurt: { near: 9, far: 19, floor: 10, ceiling: 62 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 126 },
      },
      Head: {
        anchor: 20,
        hurt: { near: 4, far: 10, floor: 10, ceiling: 30 },
        drawn: { bearing: 2, width: 16, bottomInset: 0, height: 42 },
      },
      RaisedKnee: {
        anchor: 20,
        hurt: { near: 3, far: 11, floor: 10, ceiling: 55 },
        drawn: { bearing: 0, width: 24, bottomInset: 0, height: 122 },
      },
    },
    { SideOn: 'Upright' },
  ),
  [EntityKind.Basketball]: poseSheet('basketball', {
    Ball: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 4, width: 8, bottomInset: 0, height: 16 },
    },
  }),
};

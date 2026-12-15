import { EntityKind } from '../../game/entities/kinds.js';
import { poseSheet } from './sheet.js';

/** The pose sheets of the Mafioso, MafiosoBlade (see `poseSheet` for the naming and ordering rules). */
export const mafiosoPoses = {
  [EntityKind.Mafioso]: poseSheet('mafioso', {
    WalkWide: {
      anchor: 20,
      hurt: { near: 6, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 82 },
    },
    WalkUpright: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 16, bottomInset: 0, height: 84 },
    },
    WalkStep: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 1, width: 20, bottomInset: 0, height: 84 },
    },
    KnifeForward: {
      anchor: 20,
      hurt: { near: 4, far: 11, floor: 12, ceiling: 36 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    KneeRaised: {
      anchor: 24,
      hurt: { near: 10, far: 19, floor: 12, ceiling: 37 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    Grounded: {
      anchor: 24,
      hurt: { near: 4, far: 19, floor: 2, ceiling: 13 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 28 },
    },
    FallingSeated: {
      anchor: 18,
      hurt: { near: 5, far: 12, floor: 12, ceiling: 37 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    BladeRaised: {
      anchor: 20,
      hurt: { near: 5, far: 12, floor: 12, ceiling: 37 },
      drawn: { bearing: 0, width: 23, bottomInset: 0, height: 84 },
    },
    Head: {
      anchor: 20,
      hurt: { near: 3, far: 10, floor: 2, ceiling: 16 },
      drawn: { bearing: 0, width: 12, bottomInset: 0, height: 34 },
    },
    KnifeLow: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 82 },
    },
    KnifeRetracted: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 24, bottomInset: 0, height: 76 },
    },
    BladeOverhead: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 0, width: 21, bottomInset: 0, height: 82 },
    },
    StrikeRecover: {
      anchor: 20,
      hurt: { near: 8, far: 13, floor: 12, ceiling: 40 },
      drawn: { bearing: 2, width: 22, bottomInset: 0, height: 76 },
    },
    CurledForward: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 1, width: 33, bottomInset: 2, height: 38 },
    },
    CurledSide: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 4, width: 32, bottomInset: 2, height: 40 },
    },
    CurledBack: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 7, width: 29, bottomInset: 2, height: 38 },
    },
    CurledLow: {
      anchor: 36,
      hurt: { near: 5, far: 17, floor: 0, ceiling: 41 },
      drawn: { bearing: 2, width: 33, bottomInset: 2, height: 40 },
    },
  }),
  [EntityKind.MafiosoBlade]: poseSheet('mafioso-blade', {
    Horizontal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 32, height: 4 },
    },
    Diagonal: {
      anchor: 12,
      hurt: { near: 128, far: 128, floor: 127, ceiling: 127 },
      drawn: { bearing: 0, width: 12, bottomInset: 2, height: 10 },
    },
  }),
};

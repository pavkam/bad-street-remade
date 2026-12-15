import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../../../data/poses/sheet.js';

/** The Scalper's poses, in the order its sprite sheet holds them (never sort it). */
export const scalperSheet = poseSheet('scalper', {
  WalkUpright: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 }, bearing: 2 },
  WalkWide: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  WalkForward: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
  OpenCoat: { anchor: 24, hurt: { near: 128, far: 128, floor: 127, ceiling: 127 } },
});

/** The InvisibleScalper's poses, in the order its sprite sheet holds them (never sort it). */
export const invisibleScalperSheet = poseSheet('invisible-scalper', {
  BlankA: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankB: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankC: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankD: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankE: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankF: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 20 }, blank: true },
  BlankG: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankH: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
  BlankI: { anchor: 24, hurt: { near: 5, far: 17, floor: 12, ceiling: 40 }, blank: true },
});

export const scalperPoses = {
  [EntityKind.Scalper]: scalperSheet,
  [EntityKind.InvisibleScalper]: invisibleScalperSheet,
};

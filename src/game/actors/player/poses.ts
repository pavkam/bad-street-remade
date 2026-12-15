import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Player's poses, in the order its sprite sheet holds them (never sort it). */
export const sheet = poseSheet('player', {
  WalkWide: { anchor: 22, hurt: { near: 4, far: 13, floor: 14, ceiling: 40 } },
  WalkUpright: { anchor: 22, hurt: { near: 8, far: 14, floor: 14, ceiling: 40 }, bearing: 4 },
  WalkFrontFoot: { anchor: 22, hurt: { near: 8, far: 14, floor: 14, ceiling: 40 }, bearing: 1 },
  WalkBent: { anchor: 22, hurt: { near: 7, far: 14, floor: 14, ceiling: 40 }, bearing: 4 },
  Ready: { anchor: 26, hurt: { near: 9, far: 16, floor: 14, ceiling: 40 }, bearing: 2 },
  ShortPunch: { anchor: 26, hurt: { near: 9, far: 17, floor: 14, ceiling: 39 } },
  Crouch: { anchor: 24, hurt: { near: 3, far: 21, floor: 3, ceiling: 18 } },
  JumpTucked: { anchor: 24, hurt: { near: 7, far: 16, floor: 38, ceiling: 58 }, bottomInset: 52 },
  FlyingKick: { anchor: 18, hurt: { near: 4, far: 13, floor: 37, ceiling: 61 }, bottomInset: 56 },
  StrikeExtended: { anchor: 26, hurt: { near: 10, far: 17, floor: 14, ceiling: 39 } },
  StrikeRecoil: { anchor: 36, hurt: { near: 3, far: 11, floor: 14, ceiling: 36 } },
  StrikeRaised: { anchor: 18, hurt: { near: 7, far: 14, floor: 14, ceiling: 39 } },
  GrabOverhead: { anchor: 18, hurt: { near: 5, far: 12, floor: 14, ceiling: 39 } },
  LiftOverhead: { anchor: 18, hurt: { near: 5, far: 12, floor: 14, ceiling: 39 } },
  JumpRaised: {
    anchor: 16,
    hurt: { near: 3, far: 10, floor: 16, ceiling: 39 },
    bottomInset: 10,
    picture: 'JumpTucked',
  },
  LeapBent: { anchor: 20, hurt: { near: 5, far: 12, floor: 16, ceiling: 35 } },
  KneeRaised: { anchor: 22, hurt: { near: 3, far: 10, floor: 16, ceiling: 38 } },
  BentForward: { anchor: 26, hurt: { near: 7, far: 13, floor: 14, ceiling: 32 } },
  SweepGuard: { anchor: 18, hurt: { near: 4, far: 16, floor: 14, ceiling: 36 } },
  FallingBack: { anchor: 18, hurt: { near: 4, far: 12, floor: 14, ceiling: 35 } },
  FallingSeated: { anchor: 22, hurt: { near: 6, far: 14, floor: 14, ceiling: 34 } },
  Grounded: { anchor: 26, hurt: { near: 5, far: 18, floor: 3, ceiling: 11 } },
  GuardBent: { anchor: 36, hurt: { near: 19, far: 28, floor: 14, ceiling: 36 }, bearing: 13 },
  Squat: { anchor: 20, hurt: { near: 3, far: 11, floor: 15, ceiling: 35 } },
  ThrowReach: { anchor: 24, hurt: { near: 5, far: 16, floor: 12, ceiling: 29 } },
  ThrowExtend: { anchor: 24, hurt: { near: 5, far: 16, floor: 12, ceiling: 29 } },
  Rising: { anchor: 32, hurt: { near: 13, far: 23, floor: 14, ceiling: 39 }, bearing: 3 },
  KneeDrive: { anchor: 26, hurt: { near: 10, far: 16, floor: 14, ceiling: 38 } },
  OverheadReach: { anchor: 36, hurt: { near: 14, far: 20, floor: 14, ceiling: 38 } },
  AirPunch: { anchor: 24, hurt: { near: 5, far: 12, floor: 16, ceiling: 38 } },
  SideKick: { anchor: 18, hurt: { near: 7, far: 15, floor: 16, ceiling: 37 } },
  AlternatePunch: { anchor: 28, hurt: { near: 9, far: 15, floor: 16, ceiling: 23 }, bearing: 2 },
  SweepTurn: { anchor: 16, hurt: { near: 3, far: 10, floor: 15, ceiling: 37 } },
});

export const poses = {
  [EntityKind.Player]: sheet,
};

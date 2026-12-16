import { EntityKind } from '../../entities/kinds.js';
import { poseSheet } from '../shared/pose-sheet.js';

/** The Player's poses. */
export const sheet = poseSheet(
  'player',
  {
    WalkWide: { anchor: 44, hurt: { near: 8, far: 26, floor: 28, ceiling: 80 } },
    WalkUpright: { anchor: 44, hurt: { near: 16, far: 28, floor: 28, ceiling: 80 }, bearing: 8 },
    WalkFrontFoot: { anchor: 44, hurt: { near: 16, far: 28, floor: 28, ceiling: 80 }, bearing: 2 },
    WalkBent: { anchor: 44, hurt: { near: 14, far: 28, floor: 28, ceiling: 80 }, bearing: 8 },
    Ready: { anchor: 52, hurt: { near: 18, far: 32, floor: 28, ceiling: 80 }, bearing: 4 },
    ShortPunch: { anchor: 52, hurt: { near: 18, far: 34, floor: 28, ceiling: 78 } },
    Crouch: { anchor: 48, hurt: { near: 6, far: 42, floor: 6, ceiling: 36 } },
    JumpTucked: {
      anchor: 48,
      hurt: { near: 14, far: 32, floor: 76, ceiling: 116 },
      bottomInset: 52,
    },
    FlyingKick: { hurt: { near: 8, far: 26, floor: 74, ceiling: 122 }, bottomInset: 56 },
    StrikeExtended: { anchor: 52, hurt: { near: 20, far: 34, floor: 28, ceiling: 78 } },
    StrikeRecoil: { anchor: 72, hurt: { near: 6, far: 22, floor: 28, ceiling: 72 } },
    StrikeRaised: { hurt: { near: 14, far: 28, floor: 28, ceiling: 78 } },
    GrabOverhead: { hurt: { near: 10, far: 24, floor: 28, ceiling: 78 } },
    LiftOverhead: { hurt: { near: 10, far: 24, floor: 28, ceiling: 78 } },
    JumpRaised: {
      anchor: 32,
      hurt: { near: 6, far: 20, floor: 32, ceiling: 78 },
      bottomInset: 10,
      picture: 'JumpTucked',
    },
    LeapBent: { anchor: 40, hurt: { near: 10, far: 24, floor: 32, ceiling: 70 } },
    KneeRaised: { anchor: 44, hurt: { near: 6, far: 20, floor: 32, ceiling: 76 } },
    BentForward: { anchor: 52, hurt: { near: 14, far: 26, floor: 28, ceiling: 64 } },
    SweepGuard: { hurt: { near: 8, far: 32, floor: 28, ceiling: 72 } },
    FallingBack: { hurt: { near: 8, far: 24, floor: 28, ceiling: 70 } },
    FallingSeated: { anchor: 44, hurt: { near: 12, far: 28, floor: 28, ceiling: 68 } },
    Grounded: { anchor: 52, hurt: { near: 10, far: 36, floor: 6, ceiling: 22 } },
    GuardBent: { anchor: 72, hurt: { near: 38, far: 56, floor: 28, ceiling: 72 }, bearing: 26 },
    Squat: { anchor: 40, hurt: { near: 6, far: 22, floor: 30, ceiling: 70 } },
    ThrowReach: { anchor: 48, hurt: { near: 10, far: 32, floor: 24, ceiling: 58 } },
    ThrowExtend: { anchor: 48, hurt: { near: 10, far: 32, floor: 24, ceiling: 58 } },
    Rising: { anchor: 64, hurt: { near: 26, far: 46, floor: 28, ceiling: 78 }, bearing: 6 },
    KneeDrive: { anchor: 52, hurt: { near: 20, far: 32, floor: 28, ceiling: 76 } },
    OverheadReach: { anchor: 72, hurt: { near: 28, far: 40, floor: 28, ceiling: 76 } },
    AirPunch: { anchor: 48, hurt: { near: 10, far: 24, floor: 32, ceiling: 76 } },
    SideKick: { hurt: { near: 14, far: 30, floor: 32, ceiling: 74 } },
    AlternatePunch: { anchor: 56, hurt: { near: 18, far: 30, floor: 32, ceiling: 46 }, bearing: 4 },
    SweepTurn: { anchor: 32, hurt: { near: 6, far: 20, floor: 30, ceiling: 74 } },
  },
  {},
  undefined,
  { common: { anchor: 36 } },
);

export const poses = {
  [EntityKind.Player]: sheet,
};
